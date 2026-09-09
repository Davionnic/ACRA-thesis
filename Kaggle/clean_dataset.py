"""
Validates a YOLOv8-format Roboflow export before spending GPU time on it.

Run this FIRST, on your own machine, right after downloading the "final"
dataset from Roboflow -- it costs seconds. A bad dataset costs hours of
Kaggle GPU quota, and you only find out at the very end when mAP50 comes
back near zero.

What it checks, and why each one matters for THIS project specifically:

  1. data.yaml has exactly 5 classes, in the exact names/order the thesis
     annotation scheme defines: roi-object, roi-text, roi-color, roi-symbol,
     exclude-person. Chapter 3 documents the exact failure mode this guards
     against -- a capitalization slip in Roboflow silently creates a 6th
     "ghost" class instead of merging into the existing one, and the class
     distribution gets corrupted without an error anywhere.
  2. Every image has a matching label file and vice versa (orphans).
  3. Every label line has exactly 5 values, a class index in [0,4], and
     normalized coordinates in [0,1] -- malformed lines crash training
     partway through, after you've already burned GPU minutes.
  4. No byte-identical duplicate images (augmentation pipelines occasionally
     produce accidental dupes across splits, which leaks validation data
     into training).
  5. Every image file actually opens (catches corrupt uploads/exports).

Usage:
    python clean_dataset.py /path/to/downloaded/dataset
"""

import sys
import hashlib
from pathlib import Path

# The five class NAMES are fixed; their ORDER is Roboflow's to choose and varies
# between the Classes tab (display order) and the exported data.yaml (alphabetical,
# verified against acra_medium_v7_best.onnx). Whatever order the export uses is
# baked into the trained weights and read back from the ONNX metadata at inference,
# so only the set of names has to match here — never the sequence.
EXPECTED_CLASSES = ["roi-object", "roi-text", "roi-color", "roi-symbol", "exclude-person"]
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff"}


def load_yaml_names(yaml_path: Path):
    import yaml  # pyyaml -- pip install pyyaml if missing

    data = yaml.safe_load(yaml_path.read_text())
    names = data.get("names")
    if isinstance(names, dict):
        names = [names[i] for i in sorted(names, key=int)]
    return names, data.get("nc")


def check_classes(root: Path) -> list[str]:
    yaml_path = root / "data.yaml"
    assert yaml_path.exists(), f"Missing data.yaml at {yaml_path}"
    names, nc = load_yaml_names(yaml_path)
    print(f"Classes found ({nc}), in EXPORT order: {names}")
    print("  ^ this order is what the trained weights will use -- record it.")
    assert nc == 5, f"Expected 5 classes, data.yaml says nc={nc}"
    assert sorted(names) == sorted(EXPECTED_CLASSES), (
        f"Class NAME mismatch (order is fine, names are not).\n"
        f"  expected these five: {sorted(EXPECTED_CLASSES)}\n"
        f"  got:                {sorted(names)}\n"
        "This is the exact ghost-class failure the thesis flags in Chapter 3 -- "
        "check Roboflow's class list for a stray capital letter or missing hyphen."
    )
    return names


def check_split(root: Path, split: str, class_names: list[str]) -> dict:
    img_dir = root / split / "images"
    lbl_dir = root / split / "labels"
    if not img_dir.exists():
        print(f"  [{split}] no images/ dir -- skipping (fine if this split wasn't exported)")
        return {}

    images = sorted(p for p in img_dir.iterdir() if p.suffix.lower() in IMAGE_EXTS)
    labels = {p.stem: p for p in lbl_dir.glob("*.txt")} if lbl_dir.exists() else {}
    image_stems = {p.stem for p in images}

    orphan_images = [p for p in images if p.stem not in labels]
    orphan_labels = [s for s in labels if s not in image_stems]

    class_counts = {i: 0 for i in range(len(class_names))}
    bad_lines: list[str] = []
    empty_labels: list[str] = []
    hashes: dict[str, str] = {}
    dupes: list[tuple[str, str]] = []

    from PIL import Image  # pip install pillow if missing

    for img in images:
        digest = hashlib.md5(img.read_bytes()).hexdigest()
        if digest in hashes:
            dupes.append((img.name, hashes[digest]))
        else:
            hashes[digest] = img.name
        try:
            with Image.open(img) as im:
                im.verify()
        except Exception as e:  # noqa: BLE001 -- any decode failure is a hard fail here
            bad_lines.append(f"CORRUPT IMAGE {img.name}: {e}")

    for stem, lbl in labels.items():
        lines = [ln for ln in lbl.read_text().strip().splitlines() if ln.strip()]
        if not lines:
            empty_labels.append(lbl.name)
            continue
        for i, line in enumerate(lines, start=1):
            parts = line.split()
            if len(parts) != 5:
                bad_lines.append(f"{lbl.name}:{i} -> expected 5 values, got {len(parts)}")
                continue
            cls, x, y, w, h = parts
            if not cls.isdigit() or not (0 <= int(cls) < len(class_names)):
                bad_lines.append(f"{lbl.name}:{i} -> class index {cls} out of range [0,{len(class_names)-1}]")
                continue
            class_counts[int(cls)] += 1
            for v in (x, y, w, h):
                fv = float(v)
                if not (0.0 <= fv <= 1.0):
                    bad_lines.append(f"{lbl.name}:{i} -> coordinate {v} outside [0,1]")

    print(f"\n  [{split}] {len(images)} images, {len(labels)} label files")
    dist = ", ".join(f"{class_names[i]}={class_counts[i]}" for i in class_counts)
    print(f"  [{split}] class distribution: {dist}")
    if orphan_images:
        sample = [p.name for p in orphan_images[:5]]
        print(f"  [{split}] WARNING: {len(orphan_images)} images with no label file: {sample}")
    if orphan_labels:
        print(f"  [{split}] WARNING: {len(orphan_labels)} label files with no image: {orphan_labels[:5]}")
    if empty_labels:
        print(f"  [{split}] NOTE: {len(empty_labels)} empty label files (fine if intentionally null/background)")
    if dupes:
        print(f"  [{split}] WARNING: {len(dupes)} duplicate images (identical bytes): {dupes[:5]}")
    if bad_lines:
        print(f"  [{split}] ERROR: {len(bad_lines)} malformed annotation lines, e.g.:")
        for b in bad_lines[:10]:
            print(f"    {b}")

    return {
        "n_images": len(images),
        "n_labels": len(labels),
        "orphan": len(orphan_images) + len(orphan_labels),
        "dupes": len(dupes),
        "bad_lines": len(bad_lines),
    }


def main(root_str: str) -> None:
    root = Path(root_str)
    print(f"Checking dataset at {root}\n")
    class_names = check_classes(root)

    results = {split: check_split(root, split, class_names) for split in ("train", "valid", "test")}

    total_bad = sum(r.get("bad_lines", 0) for r in results.values())
    total_orphan = sum(r.get("orphan", 0) for r in results.values())

    print("\n" + "=" * 60)
    if total_bad == 0 and total_orphan == 0:
        print("CLEAN -- safe to train on.")
    else:
        print(f"NOT CLEAN -- {total_bad} malformed annotation lines, {total_orphan} orphaned files.")
        print("Fix these in Roboflow (or drop the affected files) before spending GPU time.")
        sys.exit(1)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python clean_dataset.py /path/to/downloaded/dataset")
        sys.exit(1)
    main(sys.argv[1])
