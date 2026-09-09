# Kaggle datasets — offline copies

Every dataset used for training lives here as a zip, so nothing depends on one
Kaggle account staying alive. If the GPU quota on `zeref824` runs out, swap the
API token and re-upload from these folders — no rebuild needed.

## What's here

| folder | zip | what it is |
|---|---|---|
| `acra-drei-v1/` | 163 MB | Drei's own annotation. 500 source images, Fit-within **1024**. The clean reference — a second annotator agreed with it to within 1% on every class. |
| `acra-team-clean/` | 209 MB | Team v8 with the 89 poisoned magazine pages removed. 1,410 sources, **640**. |
| `acra-team-coco/` | 209 MB | Team-clean with `exclude-person` rebuilt from COCO + region clustering. 786 images gained a person label they never had; boxes went 3,270 face-level → 2,789 panel-level, median short side 21px → 62px. Other four classes untouched. |
| `ACRA-Thesis-Detection.v8-final-dataset-v1.yolov8.zip` | 226 MB | The original untouched team export, 1,499 sources, 640. Kept for reference. |

## Moving one to your other account

```bash
# 1. point the CLI at the other account
cp ~/.kaggle/access_token ~/.kaggle/access_token.zeref824.bak
cp ~/.kaggle/access_token.<other>.bak ~/.kaggle/access_token
kaggle kernels list --mine | head -3        # confirm WHICH account answered

# 2. change the owner in the metadata, or the upload is rejected
#    edit dataset-metadata.json:  "id": "<other-username>/acra-team-clean"

# 3. upload FROM INSIDE the folder
cd Kaggle/datasets/acra-team-clean
kaggle datasets create -p . --dir-mode skip
```

**Run it from inside the folder, not with `-p Kaggle/datasets/acra-team-clean`.**
The CLI pastes the `-p` path into a temp *filename*, and the slashes become
directory names that do not exist:

```
[Errno 2] No such file or directory:
  ...\.kaggle/uploads\Kaggle/datasets/acra-team-clean_acra-team-clean.zip.json
```

## Two traps that already cost real time

**Roboflow exports contain `data.yaml` three times** — once per split, all at the
archive root. `unzip` asks and you overwrite; Kaggle's extractor refuses and the
whole dataset creation fails with `File already exists: data.yaml`. Every zip in
here was rebuilt from the extracted tree with a duplicate check:

```python
names = [p.relative_to(SRC).as_posix() for p in files]
assert len(names) == len(set(names))
```

**`datasets status` says `ready` before the files exist.** A failed upload leaves
the slug occupied, so both `status` and `datasets list` answer instantly about a
dataset with **0 bytes** in it. Confirm with `datasets files <slug>` and check the
size in the listing before pushing a notebook that depends on it.

## Resolution has to match

`IMGSZ` in `kaggle_train.py` must equal the export's Fit-within size. Training
above it upscales an already-shrunk JPEG — no new detail, 2.56× the compute for
nothing. Cell 9 measures the real JPEG size and says so in `DIAGNOSTICS.md`.

```
acra-drei-v1      -> IMGSZ = 1024, BATCH = 4
acra-team-clean   -> IMGSZ =  640, BATCH = 8
acra-team-coco    -> IMGSZ =  640, BATCH = 8
```

At 1024 halve the batch or the run dies with a CUDA OOM partway through.
