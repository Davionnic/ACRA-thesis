# Check a model with your own eyes

Scores tell you a model is 0.81. They never tell you *what it got wrong*. This
page does: you upload a poster, pick a model, and see the boxes it draws.

Everything runs on your PC. Nothing is uploaded anywhere.

---

## Run it

Two commands. Open a terminal in the project folder:

```bash
cd Kaggle/bench
.venv/Scripts/python.exe serve.py
```

`serve.py` is a tiny web server. A plain file server cannot run a detector, so
this one also listens for an uploaded image, runs the model you picked, and
sends the boxes back.

You should see:

```
serving C:\Users\johna\OneDrive\Documents\Portfolio\ACRA\Kaggle\bench
open http://127.0.0.1:8011/viewer.html
```

Open that address in your browser. To stop it, press **Ctrl+C** in the terminal.

---

## Use it

1. **Pick a model** in the dropdown at the top. The newest ones are at the end:
   `v53-stage2`, `v57-stage1`, `v57-stage2`, `v60-stage1`, `v60-stage2`.
2. **Drop in a poster**, or click to choose a file. Any JPEG or PNG works,
   including a phone photo of a printed poster.
3. **Wait.** The first run with a model takes 10-40 seconds, because a 1536 px
   model is 50 MB and has to load. After that the same model is already in
   memory and answers in a few seconds.
4. **Move the confidence slider.** Every box the model drew is sent, down to
   0.05. The slider hides the unsure ones. The live site uses **0.45**, so set
   the slider there to see what your users actually get.

### What you are looking at

| colour | meaning |
|---|---|
| green box | the hand-drawn label (only on the 50 bench test images) |
| red box | what the model predicted |

On your own uploads there is no answer key, so you only get the red boxes.

### What to look for

- **People.** This is the class that has been weakest. Does every person on the
  poster get a box? A missed person is not protected during re-encoding, so
  their colours can get changed.
- **Colour blocks** (`roi-color`). Does it find the solid red/green areas, and
  does it leave scattered or irregular colour alone?
- **Boxes near 0.45.** Slide just above and just below that line. Anything that
  appears and disappears there is a box that can flip between runs on a
  slightly different copy of the same image.

---

## Compare two models on the same poster

The dropdown reloads without clearing your image, so: pick `v53-stage2`, look,
then switch to `v60-stage2` and look again. The difference between those two is
only how strictly people were labelled during training, so watch the person
boxes.

Measured on the 50-image bench set, `exclude-person` AP50:

| model | person labelling cutoff | person score |
|---|---|---|
| v53-stage2 | 0.25 | 0.717 |
| v57-stage2 | 0.35 | 0.776 |
| **v60-stage2** | 0.45 | **0.812** |

---

## Traps

- **Use the venv's Python**, `.venv/Scripts/python.exe`, not a plain `python`.
  The viewer needs `ultralytics`, which is installed only inside that folder.
  Running plain `python serve.py` fails with `ModuleNotFoundError: ultralytics`.
- **It uses your CPU hard while a model runs.** One image is a few seconds, so
  it is nothing like a full scoring run, but do not leave it looping.
- **Port 8011 must be free.** If you see `address already in use`, an older
  `serve.py` is still running. Close that terminal window.
- **A model has to exist on disk** under `Kaggle/models/<version>/`. The
  dropdown is built from `CANDIDATES` in `compare_models.py`; a name listed
  there with a missing file will fail when you pick it.

## Verify it is working

```bash
curl -s http://127.0.0.1:8011/models
```

That prints the list of model names the server can run. If `v60-stage2` is in
the list, everything is wired up.
