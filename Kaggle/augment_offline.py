#!/usr/bin/env python3
"""
augment_offline.py -- bake extra training copies MYSELF, with a multiplier I set.

WHY THIS EXISTS, AND WHAT IT IS NOT FOR
---------------------------------------
Ultralytics already re-rolls augmentation every epoch, so a baked multiplier is
normally WORSE than doing nothing: 160 epochs already means 160 fresh rolls,
while 3 baked copies means the same 3 pictures seen 160 times. Photocopy of a
photocopy versus a new photo each time.

So this script does NOT re-do what the trainer already does (flip, mosaic, hsv,
scale, translate). It does the things the trainer CANNOT do, which all come from
one fact about ACRA: the user is holding a phone up to a printed poster or a
screen. That produces damage no standard augmentation models --

  * the poster is photographed at an angle          -> perspective
  * a lamp or window reflects off the paper         -> glare gradient
  * phone JPEG, then re-compressed on upload        -> recompression artifacts
  * the phone was moving                            -> motion blur
  * the photo was downscaled and blown back up      -> resample softness
  * the room is dim, or one corner is blown out     -> uneven exposure

THE SAFETY CONTRACT (this is the part that makes a multiplier trustworthy)
--------------------------------------------------------------------------
A baked augmentation that moves the picture but not the boxes silently poisons
the dataset -- the model learns that the label sits NEXT to the thing. Every
guard below exists to make that impossible to ship:

 1. Geometry is ONE homography per copy. The image and the four corners of every
    box go through the exact same 3x3 matrix, so they cannot drift apart.
 2. A box warped partly off-canvas is clipped, then DROPPED if under KEEP_AREA
    of its original area -- a sliver box is a wrong box.
 3. Photometric effects never touch coordinates at all, by construction.
 4. valid/ and test/ are copied byte-for-byte. Augmenting them would inflate the
    score against a dataset nobody will ever photograph.
 5. --verify renders a contact sheet with the boxes drawn ON the augmented
    images, so the check is something you can look at, not a number I claim.

USAGE
    python augment_offline.py SRC DST --mult 3
    python augment_offline.py SRC DST --mult 3 --verify 12   # + contact sheet
"""
from __future__ import annotations

import argparse
import io
import math
import random
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

# A warped box keeping less than this share of its original area is dropped
# rather than shipped as a sliver that no longer covers the thing it names.
KEEP_AREA = 0.40

IMG_EXT = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


# --------------------------------------------------------------------------
# geometry
# --------------------------------------------------------------------------
def _homography(src_pts, dst_pts):
    """3x3 matrix taking each src point to its dst point.

    Eight unknowns, eight equations (two per corner), solved directly. The ninth
    element is pinned to 1 because a homography only matters up to scale.
    """
    a, b = [], []
    for (x, y), (u, v) in zip(src_pts, dst_pts):
        a.append([x, y, 1, 0, 0, 0, -u * x, -u * y])
        b.append(u)
        a.append([0, 0, 0, x, y, 1, -v * x, -v * y])
        b.append(v)
    h = np.linalg.solve(np.asarray(a, dtype=np.float64), np.asarray(b, dtype=np.float64))
    return np.append(h, 1.0).reshape(3, 3)


def _apply_h(h, pts):
    """Push Nx2 points through the homography."""
    homo = np.hstack([pts, np.ones((len(pts), 1))])
    out = homo @ h.T
    return out[:, :2] / out[:, 2:3]


def _random_geometry(w, h, rng, strength):
    """A mild off-angle-photo warp: perspective plus a little rotation.

    `strength` 0..1 scales how far a corner may wander. Kept small on purpose:
    content that leaves the canvas is what destroys boxes.
    """
    jitter = 0.055 * strength
    corners = np.array([[0, 0], [w, 0], [w, h], [0, h]], dtype=np.float64)
    dst = corners.copy()
    for i in range(4):
        dst[i, 0] += rng.uniform(-jitter, jitter) * w
        dst[i, 1] += rng.uniform(-jitter, jitter) * h

    # small rotation about the centre, on top of the perspective
    ang = math.radians(rng.uniform(-4.0, 4.0) * strength)
    cx, cy = w / 2.0, h / 2.0
    ca, sa = math.cos(ang), math.sin(ang)
    rot = np.array([
        [ca, -sa, cx - ca * cx + sa * cy],
        [sa, ca, cy - sa * cx - ca * cy],
        [0, 0, 1],
    ])
    return rot @ _homography(corners, dst)


def _warp(img, h):
    """PIL wants the INVERSE mapping (output pixel -> where to read it from)."""
    inv = np.linalg.inv(h)
    inv = inv / inv[2, 2]
    coeffs = inv.flatten()[:8]
    return img.transform(
        img.size, Image.PERSPECTIVE, coeffs,
        resample=Image.BICUBIC, fillcolor=(124, 124, 124),
    )


def _warp_boxes(boxes, h, w, ht):
    """Move YOLO boxes through the SAME matrix as the pixels.

    A rotated rectangle is not a rectangle and YOLO boxes must stay
    axis-aligned, so the output is the bounding box of the four warped corners.
    Returns only the boxes that survived the KEEP_AREA rule.
    """
    kept = []
    for cls, cx, cy, bw, bh in boxes:
        x1, y1 = (cx - bw / 2) * w, (cy - bh / 2) * ht
        x2, y2 = (cx + bw / 2) * w, (cy + bh / 2) * ht
        pts = np.array([[x1, y1], [x2, y1], [x2, y2], [x1, y2]], dtype=np.float64)
        out = _apply_h(h, pts)

        nx1, ny1 = out[:, 0].min(), out[:, 1].min()
        nx2, ny2 = out[:, 0].max(), out[:, 1].max()
        area_before = max((nx2 - nx1) * (ny2 - ny1), 1e-9)

        nx1, ny1 = max(nx1, 0.0), max(ny1, 0.0)
        nx2, ny2 = min(nx2, float(w)), min(ny2, float(ht))
        if nx2 <= nx1 or ny2 <= ny1:
            continue
        if ((nx2 - nx1) * (ny2 - ny1)) / area_before < KEEP_AREA:
            continue

        kept.append((
            cls,
            ((nx1 + nx2) / 2) / w,
            ((ny1 + ny2) / 2) / ht,
            (nx2 - nx1) / w,
            (ny2 - ny1) / ht,
        ))
    return kept


# --------------------------------------------------------------------------
# photometric -- none of these touch a coordinate
# --------------------------------------------------------------------------
def _glare(img, rng):
    """A soft bright blob, like a lamp or window reflecting off the paper."""
    w, h = img.size
    gx, gy = rng.uniform(0, w), rng.uniform(0, h)
    radius = rng.uniform(0.25, 0.55) * max(w, h)
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.sqrt((xx - gx) ** 2 + (yy - gy) ** 2) / radius
    mask = np.clip(1.0 - d, 0.0, 1.0) ** 2 * rng.uniform(0.15, 0.45)
    arr = np.asarray(img, dtype=np.float32)
    arr = arr + mask[..., None] * (255.0 - arr)
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))


def _uneven_exposure(img, rng):
    """One side lit more than the other -- a very common hand-held poster shot."""
    w, h = img.size
    horizontal = rng.random() < 0.5
    if horizontal:
        grad = np.tile(np.linspace(-1.0, 1.0, w, dtype=np.float32), (h, 1))
    else:
        grad = np.tile(np.linspace(-1.0, 1.0, h, dtype=np.float32)[:, None], (1, w))
    amt = rng.uniform(0.10, 0.30) * (1 if rng.random() < 0.5 else -1)
    arr = np.asarray(img, dtype=np.float32) * (1.0 + grad[..., None] * amt)
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))


def _motion_blur(img, rng):
    """Approximated with a small gaussian. A true directional kernel needs cv2
    and the difference is not worth the extra dependency here."""
    return img.filter(ImageFilter.GaussianBlur(rng.uniform(0.6, 1.8)))


def _resample_softness(img, rng):
    """Shrink then blow back up: the detail loss of a resized upload."""
    w, h = img.size
    f = rng.uniform(0.45, 0.75)
    small = img.resize((max(int(w * f), 32), max(int(h * f), 32)), Image.BILINEAR)
    return small.resize((w, h), Image.BICUBIC)


def _colour(img, rng):
    img = ImageEnhance.Brightness(img).enhance(rng.uniform(0.75, 1.25))
    img = ImageEnhance.Contrast(img).enhance(rng.uniform(0.80, 1.25))
    img = ImageEnhance.Color(img).enhance(rng.uniform(0.70, 1.30))
    return img


def _recompress(img, rng):
    """Real JPEG artifacts, produced by actually re-encoding at low quality."""
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=rng.randint(30, 72))
    buf.seek(0)
    return Image.open(buf).convert("RGB")


PHOTOMETRIC = [_colour, _glare, _uneven_exposure, _motion_blur, _resample_softness]


def augment_once(img, boxes, rng, geom_p=0.8):
    """One augmented copy: at most one geometry step, then 1-3 photometric ones."""
    out, out_boxes = img, boxes
    if rng.random() < geom_p:
        h = _random_geometry(img.width, img.height, rng, strength=rng.uniform(0.5, 1.0))
        out = _warp(out, h)
        out_boxes = _warp_boxes(out_boxes, h, img.width, img.height)

    for fn in rng.sample(PHOTOMETRIC, rng.randint(1, 3)):
        out = fn(out, rng)
    if rng.random() < 0.6:
        out = _recompress(out, rng)
    return out, out_boxes


# --------------------------------------------------------------------------
# dataset plumbing
# --------------------------------------------------------------------------
def read_labels(path):
    if not path.exists():
        return []
    rows = []
    for line in path.read_text().splitlines():
        parts = line.split()
        if len(parts) < 5:
            continue
        rows.append((int(parts[0]), *(float(p) for p in parts[1:5])))
    return rows


def write_labels(path, boxes):
    path.write_text("".join(
        f"{c} {cx:.6f} {cy:.6f} {w:.6f} {h:.6f}\n" for c, cx, cy, w, h in boxes
    ))


def check_boxes(boxes, where):
    """Guard at the point of writing -- a bad label must never reach disk."""
    for c, cx, cy, w, h in boxes:
        assert c >= 0, f"{where}: negative class id"
        assert 0.0 <= cx <= 1.0 and 0.0 <= cy <= 1.0, f"{where}: centre outside the image"
        assert 0.0 < w <= 1.0 and 0.0 < h <= 1.0, f"{where}: zero or oversized box"


def augment_split(src, dst, mult, seed):
    src_img, src_lbl = src / "images", src / "labels"
    dst_img, dst_lbl = dst / "images", dst / "labels"
    dst_img.mkdir(parents=True, exist_ok=True)
    dst_lbl.mkdir(parents=True, exist_ok=True)

    files = sorted(p for p in src_img.iterdir() if p.suffix.lower() in IMG_EXT)
    stats = {"originals": 0, "copies": 0, "boxes_in": 0, "boxes_out": 0, "boxes_dropped": 0}

    for n, ip in enumerate(files):
        boxes = read_labels(src_lbl / (ip.stem + ".txt"))
        stats["originals"] += 1
        stats["boxes_in"] += len(boxes)

        shutil.copy2(ip, dst_img / ip.name)
        write_labels(dst_lbl / (ip.stem + ".txt"), boxes)

        if not mult:
            continue

        # Seeded per image, so a re-run reproduces the dataset exactly and two
        # images never share a random stream.
        rng = random.Random(f"{seed}:{ip.name}")
        with Image.open(ip) as im:
            im = im.convert("RGB")
            for k in range(mult):
                aug, aug_boxes = augment_once(im, boxes, rng)
                check_boxes(aug_boxes, f"{ip.name} copy {k}")
                aug.save(dst_img / f"{ip.stem}_aug{k}.jpg", quality=92)
                write_labels(dst_lbl / f"{ip.stem}_aug{k}.txt", aug_boxes)
                stats["copies"] += 1
                stats["boxes_out"] += len(aug_boxes)
                stats["boxes_dropped"] += len(boxes) - len(aug_boxes)

        if n % 100 == 0:
            print(f"  {n}/{len(files)}", flush=True)
    return stats


def contact_sheet(split_dir, out_png, count):
    """Draw the labels ON the augmented images. If the boxes drifted, you see it."""
    imgs = sorted(p for p in (split_dir / "images").iterdir() if "_aug" in p.stem)
    if not imgs:
        print("no augmented images to verify")
        return
    picks = imgs[:: max(len(imgs) // count, 1)][:count]
    cell, cols = 420, 4
    rows = math.ceil(len(picks) / cols)
    sheet = Image.new("RGB", (cols * cell, rows * cell), (30, 30, 34))
    palette = [(255, 92, 92), (92, 200, 255), (120, 255, 140), (255, 210, 90), (220, 130, 255)]

    for i, p in enumerate(picks):
        with Image.open(p) as im:
            im = im.convert("RGB")
            w, h = im.size
            d = ImageDraw.Draw(im)
            for c, cx, cy, bw, bh in read_labels(split_dir / "labels" / (p.stem + ".txt")):
                d.rectangle(
                    [(cx - bw / 2) * w, (cy - bh / 2) * h, (cx + bw / 2) * w, (cy + bh / 2) * h],
                    outline=palette[c % len(palette)], width=max(int(w / 260), 2),
                )
            im.thumbnail((cell - 8, cell - 8))
            sheet.paste(im, ((i % cols) * cell + 4, (i // cols) * cell + 4))

    sheet.save(out_png)
    print(f"contact sheet -> {out_png}  ({len(picks)} images)")


def main(argv=None):
    ap = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("src", type=Path, help="YOLO dataset root (train/ valid/ test/)")
    ap.add_argument("dst", type=Path, help="where to write the augmented copy")
    ap.add_argument("--mult", type=int, default=3, help="extra copies per TRAIN image")
    ap.add_argument("--seed", type=int, default=0)
    ap.add_argument("--verify", type=int, default=0, metavar="N",
                    help="also render N augmented images with their boxes drawn on")
    args = ap.parse_args(argv)

    if not (args.src / "train").is_dir():
        print(f"no train/ under {args.src}", file=sys.stderr)
        return 1
    args.dst.mkdir(parents=True, exist_ok=True)

    print(f"train: augmenting x{args.mult}")
    stats = augment_split(args.src / "train", args.dst / "train", args.mult, args.seed)

    # valid/ and test/ are copied untouched ON PURPOSE. Augmenting the images you
    # score against measures how well the model handles MY distortions, not how
    # well it reads a poster.
    for split in ("valid", "test"):
        if (args.src / split).is_dir():
            print(f"{split}: copying untouched")
            augment_split(args.src / split, args.dst / split, 0, args.seed)

    for extra in ("data.yaml", "README.dataset.txt", "README.roboflow.txt"):
        if (args.src / extra).exists():
            shutil.copy2(args.src / extra, args.dst / extra)

    expected = stats["originals"] * (1 + args.mult)
    actual = len(list((args.dst / "train" / "images").iterdir()))
    assert actual == expected, f"expected {expected} train images, wrote {actual}"

    dropped_pct = stats["boxes_dropped"] / max(stats["boxes_in"] * args.mult, 1) * 100
    print(
        f"\ntrain {stats['originals']} originals + {stats['copies']} copies = {actual}\n"
        f"boxes: {stats['boxes_in']} in, {stats['boxes_out']} on the copies, "
        f"{stats['boxes_dropped']} dropped for warping out of frame ({dropped_pct:.1f}%)"
    )

    if args.verify:
        contact_sheet(args.dst / "train", args.dst / "verify_boxes.png", args.verify)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
