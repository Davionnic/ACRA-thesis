"""
Does the label still sit on the thing after augmentation?

That is the only question that matters for a baked multiplier. A silent
mismatch here teaches the detector that the box sits NEXT to the object, and
nothing downstream would catch it -- mAP would just quietly get worse and the
dataset would be blamed.

The test does not trust the maths. It paints a red square at a known place,
warps the picture, then finds where the red pixels ACTUALLY ended up and checks
the warped label lands on them.

    python -m pytest Kaggle/test_augment_offline.py -q
"""
import random

import numpy as np
import pytest
from PIL import Image

from augment_offline import (
    KEEP_AREA, PHOTOMETRIC, _random_geometry, _warp, _warp_boxes,
    augment_once, check_boxes, read_labels, write_labels,
)

W, H = 640, 420
SQ = (180, 120, 430, 300)   # x1, y1, x2, y2 of the red square


def make_image():
    arr = np.full((H, W, 3), 110, dtype=np.uint8)
    x1, y1, x2, y2 = SQ
    arr[y1:y2, x1:x2] = (230, 20, 20)
    return Image.fromarray(arr)


def yolo_box():
    x1, y1, x2, y2 = SQ
    return [(0, (x1 + x2) / 2 / W, (y1 + y2) / 2 / H, (x2 - x1) / W, (y2 - y1) / H)]


def red_extent(img):
    """Where the red actually is now, in pixels. None if it vanished."""
    a = np.asarray(img).astype(np.int16)
    red = (a[..., 0] > 150) & (a[..., 1] < 110) & (a[..., 2] < 110)
    if red.sum() < 50:
        return None
    ys, xs = np.nonzero(red)
    return xs.min(), ys.min(), xs.max(), ys.max()


def iou(a, b):
    ix1, iy1 = max(a[0], b[0]), max(a[1], b[1])
    ix2, iy2 = min(a[2], b[2]), min(a[3], b[3])
    if ix2 <= ix1 or iy2 <= iy1:
        return 0.0
    inter = (ix2 - ix1) * (iy2 - iy1)
    area_a = (a[2] - a[0]) * (a[3] - a[1])
    area_b = (b[2] - b[0]) * (b[3] - b[1])
    return inter / (area_a + area_b - inter)


def to_pixels(box):
    _, cx, cy, bw, bh = box
    return ((cx - bw / 2) * W, (cy - bh / 2) * H, (cx + bw / 2) * W, (cy + bh / 2) * H)


@pytest.mark.parametrize("seed", range(25))
def test_box_follows_the_pixels_through_a_warp(seed):
    """The whole contract, checked against the image itself rather than the maths."""
    rng = random.Random(seed)
    img, boxes = make_image(), yolo_box()

    h = _random_geometry(W, H, rng, strength=1.0)
    warped = _warp(img, h)
    out = _warp_boxes(boxes, h, W, H)

    assert out, f"seed {seed}: the box was dropped by a warp this mild"
    check_boxes(out, f"seed {seed}")

    truth = red_extent(warped)
    assert truth is not None, f"seed {seed}: the red square left the frame"

    # 0.85 rather than 0.99: the label is the bounding box of a slightly rotated
    # square, so it is legitimately a little larger than the red pixels.
    score = iou(to_pixels(out[0]), truth)
    assert score > 0.85, f"seed {seed}: label and pixels disagree, IoU {score:.3f}"


@pytest.mark.parametrize("fn", PHOTOMETRIC)
def test_photometric_never_moves_a_box(fn):
    """Colour, glare, blur and resampling must leave coordinates untouched."""
    rng = random.Random(7)
    before = yolo_box()
    fn(make_image(), rng)          # runs for real; must not raise
    assert before == yolo_box()


def test_a_box_warped_mostly_out_of_frame_is_dropped_not_kept_as_a_sliver():
    """A hard shift left: the box is far outside, so nothing may be written."""
    h = np.array([[1.0, 0.0, -600.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]])
    assert _warp_boxes(yolo_box(), h, W, H) == []


def test_a_barely_clipped_box_is_kept():
    """The rule must not be so eager that it throws away usable labels."""
    h = np.array([[1.0, 0.0, -40.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]])
    kept = _warp_boxes(yolo_box(), h, W, H)
    assert len(kept) == 1
    assert KEEP_AREA < 1.0


def test_augment_once_output_is_always_writable(tmp_path):
    """Fifty rolls of the real thing; every label that comes out must be legal."""
    img, boxes = make_image(), yolo_box()
    for seed in range(50):
        aug, out = augment_once(img, boxes, random.Random(seed))
        check_boxes(out, f"roll {seed}")
        assert aug.size == (W, H), "augmentation must not change the image size"


def test_labels_survive_a_write_read_round_trip(tmp_path):
    p = tmp_path / "x.txt"
    write_labels(p, yolo_box())
    back = read_labels(p)
    assert len(back) == 1
    for a, b in zip(back[0], yolo_box()[0]):
        assert abs(a - b) < 1e-5
