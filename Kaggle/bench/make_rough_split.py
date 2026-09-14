"""
Rebuild bench/data-rough from bench/data -- the same 50 images, as phone photos.

The images are not in git because this reproduces them exactly: the clean split
IS tracked, the augmenter is tested, and the seed is fixed at 99. Run it once
after a fresh clone, then score with:

    python Kaggle/bench/compare_models.py --split data-rough

The point of this split: bench/data is clean scans. A model trained to survive
real conditions can score NO BETTER on clean scans while being much better in
the app, so without this split that improvement is invisible.
"""
import shutil
import subprocess
import sys
from pathlib import Path

BENCH = Path(__file__).resolve().parent
KAGGLE = BENCH.parent
SEED = 99

src, staging, out = BENCH / "data" / "test", BENCH / "_roughsrc", BENCH / "_roughout"
dst = BENCH / "data-rough" / "test"

if not (src / "images").is_dir():
    sys.exit(f"no clean bench split at {src}")

# augment_offline.py augments train/ and copies valid/ and test/ untouched --
# that is the right rule for a real dataset, so present the bench AS a train
# split to get it augmented at all.
shutil.rmtree(staging, ignore_errors=True)
shutil.rmtree(out, ignore_errors=True)
(staging / "train").mkdir(parents=True)
shutil.copytree(src / "images", staging / "train" / "images")
shutil.copytree(src / "labels", staging / "train" / "labels")

subprocess.run(
    [sys.executable, str(KAGGLE / "augment_offline.py"), str(staging), str(out),
     "--mult", "1", "--seed", str(SEED)],
    check=True,
)

shutil.rmtree(dst, ignore_errors=True)
(dst / "images").mkdir(parents=True)
(dst / "labels").mkdir(parents=True)

n = 0
for p in sorted((out / "train" / "images").iterdir()):
    if "_aug" not in p.stem:          # keep only the degraded copies
        continue
    stem = p.stem.replace("_aug0", "")   # same filenames as the clean split
    shutil.copy2(p, dst / "images" / (stem + p.suffix))
    shutil.copy2(out / "train" / "labels" / (p.stem + ".txt"), dst / "labels" / (stem + ".txt"))
    n += 1

shutil.rmtree(staging, ignore_errors=True)
shutil.rmtree(out, ignore_errors=True)

# The scorer's own guard expects these exact counts, so check them here rather
# than discovering a broken split minutes into a scoring run.
counts = {}
for f in (dst / "labels").glob("*.txt"):
    for line in f.read_text().splitlines():
        if line.strip():
            k = int(line.split()[0])
            counts[k] = counts.get(k, 0) + 1
expected = {0: 304, 1: 153, 2: 93, 3: 230, 4: 205}
assert n == 50, f"expected 50 images, wrote {n}"
assert counts == expected, f"ground truth drifted: {counts} != {expected}"
print(f"{n} rough images, {sum(counts.values())} boxes -- identical ground truth to the clean split")
