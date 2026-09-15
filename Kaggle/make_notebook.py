"""
Turn kaggle_train.py into an importable Kaggle notebook, one folder per version.

kaggle_train.py stays the single source of truth -- edit it, re-run this, and a
NEW version folder appears. Splits on the `# %% [Cell N]` markers, one marker
per notebook cell, and un-comments the `!pip` line (it has to stay commented in
the .py so the file still parses as Python).

    python Kaggle/make_notebook.py          # next free version number
    python Kaggle/make_notebook.py 7        # force v7

Each run writes:

    Kaggle/notebooks/v<N>/acra_train.ipynb
    Kaggle/notebooks/v<N>/kernel-metadata.json

Push it straight from that folder -- the CLI reads kernel-metadata.json from
whatever directory you point `-p` at, which is why each version gets its own:

    kaggle kernels push -p Kaggle/notebooks/v2

Why one folder per version instead of overwriting one notebook: Kaggle's API
only ever serves a kernel's LATEST run. Push a new version of the same slug and
the previous run's output becomes unreachable from the CLI. Separate slugs
(acra-train-v1, -v2, ...) keep every run's weights and diagnostics downloadable.
It also means a push can never disturb a job that is still running.
"""

import os
import ast
import builtins
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).parent
SRC = HERE / "kaggle_train.py"
NBROOT = HERE / "notebooks"

# Which account gets the kernel AND the dataset (line 125 builds the dataset
# slug from this too, so both move together). Override without editing:
#     KAGGLE_OWNER=zeref824 python Kaggle/make_notebook.py 33
# Each account has its own 30 h weekly GPU quota. When one runs dry the work
# moves to the other -- but the dataset has to exist there as well, because a
# private dataset cannot be attached across accounts. Upload it first:
#     cd Kaggle/upload/<name> && kaggle datasets create -p .
# after setting "id" in its dataset-metadata.json to the new owner.
OWNER = os.environ.get("KAGGLE_OWNER", "johnandreimartinez")
# v2-v19 ran under zeref824 with the dataset attached as a Kaggle Dataset.
# Roboflow mode needs the ROBOFLOW_API_KEY Secret, and that lives on the MAIN
# account -- proven by johnandreimartinez/acra-train-v1, the last run that
# pulled from Roboflow. Secrets cannot be created or copied through the API, so
# the run goes where the secret already is.
# The dataset to attach is NOT configured here -- it is read out of
# kaggle_train.py's DATASET_NAME below. One place to change it, so the notebook
# and the thing Kaggle mounts for it can never drift apart. Datasets arrive
# read-only at /kaggle/input; attaching one rather than downloading from
# Roboflow in-notebook is what lets a run start with no API key, since a Kaggle
# Secret can only be created and attached through the web UI.

# --- pick the version -------------------------------------------------------
NBROOT.mkdir(exist_ok=True)
existing = sorted(int(m.group(1)) for p in NBROOT.iterdir()
                  if p.is_dir() and (m := re.fullmatch(r"v(\d+)", p.name)))
if len(sys.argv) > 1:
    VERSION = int(sys.argv[1])
else:
    # v1 is already taken by a real Kaggle kernel, so never hand it out again
    VERSION = max(existing + [1]) + 1
SLUG = f"acra-train-v{VERSION}"
TITLE = f"ACRA-train-v{VERSION}"
VDIR = NBROOT / f"v{VERSION}"
if VDIR.exists():
    sys.exit(f"{VDIR} already exists -- pass a different version number, or delete it")
VDIR.mkdir()

NB = VDIR / "acra_train.ipynb"
META = VDIR / "kernel-metadata.json"

# --- build the notebook -----------------------------------------------------
text = SRC.read_text(encoding="utf-8")


# `# INLINE-FILE: x.py` pastes that file's code in place of the marker, so a
# helper module can stay a real, testable file on disk instead of being copied
# by hand into the notebook and drifting out of sync. Everything from `def
# main(` down is dropped: in a notebook __name__ IS "__main__", so a module's
# argparse entry point would fire on import and eat the kernel's argv.
#
# This happens BEFORE ast.parse and the undefined-name check below, so the
# inlined helpers count as defined and a broken helper fails here rather than
# an hour into a GPU run.
def _inline(match):
    path = HERE / match.group(1)
    src = path.read_text(encoding="utf-8")
    cut = src.find("def main(")
    if cut != -1:
        src = src[:cut]
    # `from __future__ import ...` is only legal near the top of a FILE. The
    # notebook itself is fine either way -- Jupyter compiles one cell at a time,
    # and inside its own cell the import still sits after nothing but comments
    # and a docstring, so v50 ran correctly with it. What it breaks is
    # kaggle_train.py as a .py file: every gate here reads the whole script at
    # once, and a __future__ line in the middle makes that unparseable.
    src = re.sub(r"(?m)^from __future__ import .*$", "", src)
    return "# ---- inlined from %s ----\n%s" % (match.group(1), src.rstrip())


text = re.sub(r"(?m)^# INLINE-FILE: (\S+)$", _inline, text)
tree = ast.parse(text)   # syntax gate: a typo here would cost a full push/queue cycle
# ast.parse alone is not enough: it accepts a __future__ import anywhere, while
# the interpreter rejects it at the compile step that follows parsing. Worth
# knowing in general -- ast.parse proves the code is grammatical, compile proves
# Python will actually accept it.
compile(text, str(SRC), "exec")


def undefined_names(tree: ast.AST) -> list[str]:
    """Names the script READS but never BINDS anywhere.

    `ast.parse` only proves the file is grammatical -- it happily accepts a
    name that does not exist. Run v4 died on `NameError: VERSION_NUMBER` in
    the last cell, 2.7 hours in, because Cell 3 was rewritten to mount a
    Kaggle Dataset and that variable went away while one reader stayed behind.
    Every stage had already trained; the diagnostics and the ONNX export were
    lost to a name.

    Scoping is deliberately flat: a notebook's cells all share one namespace,
    so "bound anywhere" is the right question. That makes this loose about
    locals leaking, and exact about the thing that actually bites -- a config
    constant that got deleted out from under its readers.
    """
    bound, used = set(dir(builtins)) | {"__name__", "__file__"}, {}
    for node in ast.walk(tree):
        if isinstance(node, ast.Name):
            (bound.add(node.id) if isinstance(node.ctx, (ast.Store, ast.Del))
             else used.setdefault(node.id, node.lineno))
        elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            bound.add(node.name)
            for a in getattr(node, "args", ast.arguments([], [], None, [], [], None, [])).args:
                bound.add(a.arg)
            for a in getattr(getattr(node, "args", None), "kwonlyargs", []):
                bound.add(a.arg)
        elif isinstance(node, (ast.Import, ast.ImportFrom)):
            for a in node.names:
                bound.add((a.asname or a.name).split(".")[0])
        elif isinstance(node, ast.ExceptHandler) and node.name:
            bound.add(node.name)
        elif isinstance(node, ast.arg):
            bound.add(node.arg)
    return sorted(f"{n} (first read at line {ln})"
                  for n, ln in used.items() if n not in bound)


# Read DATASET_NAME straight out of the script's own AST rather than importing
# it -- the script calls kaggle-only APIs at import time and would explode here.
_ds = [n.value.value for n in ast.walk(tree)
       if isinstance(n, ast.Assign)
       and getattr(n.targets[0], "id", "") == "DATASET_NAME"
       and isinstance(n.value, ast.Constant)]
assert len(_ds) == 1, f"expected exactly one DATASET_NAME assignment, found {len(_ds)}"
# An empty DATASET_NAME means the script downloads from Roboflow instead, so
# nothing gets attached. Attaching a dataset that does not exist on this account
# fails the push outright, which is the good kind of failure -- but only if the
# two stay in sync, hence reading it from the script rather than repeating it.
DATASET_SOURCES = [f"{OWNER}/{_ds[0]}"] if _ds[0] else []

missing = undefined_names(tree)
assert not missing, (
    "These names are read but never assigned -- the run would die with a "
    "NameError, possibly hours in:\n  " + "\n  ".join(missing)
)

# The module docstring is the setup guide -- keep it as the notebook's first
# markdown cell so the instructions travel with the file.
doc = re.match(r'^"""(.*?)"""', text, re.S)
header = doc.group(1).strip() if doc else ""
body = text[doc.end():] if doc else text

# Split on the cell markers, keeping the marker with the block that follows it.
# \w+ rather than \d+ so a suffixed marker like [Cell 4c] or [Cell 3b] becomes
# its own cell. With \d+ they matched nothing and were silently swallowed into
# the previous block, which still ran but made the notebook harder to follow.
parts = re.split(r"(?m)^# %% \[Cell \w+\][^\n]*$", body)
titles = re.findall(r"(?m)^# %% \[Cell \w+\]([^\n]*)$", body)
blocks = [p.strip("\n") for p in parts[1:]]
assert len(blocks) == len(titles), f"{len(titles)} markers but {len(blocks)} blocks"

cells = [{
    "cell_type": "markdown", "metadata": {},
    "source": [f"# {TITLE}\n", "\n", "```\n", header + "\n", "```\n"],
}]

for name, code in zip(titles, blocks):
    # `!pip` is notebook shorthand, not Python -- it lives commented in the .py
    # so ast.parse() still works, and gets switched back on here.
    code = re.sub(r"(?m)^# (!pip .*)$", r"\1", code)
    cells.append({
        "cell_type": "code", "metadata": {}, "execution_count": None,
        "outputs": [], "source": [l + "\n" for l in code.split("\n")],
    })

NB.write_text(json.dumps({
    "cells": cells,
    "metadata": {
        "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
        "language_info": {"name": "python", "version": "3.11"},
    },
    "nbformat": 4, "nbformat_minor": 5,
}, indent=1), encoding="utf-8")

META.write_text(json.dumps({
    "id": f"{OWNER}/{SLUG}",
    "title": TITLE,
    "code_file": NB.name,
    "language": "python",
    "kernel_type": "notebook",
    "is_private": True,
    "enable_gpu": True,          # saves you the sidebar click
    # enable_gpu alone lets Kaggle hand you ANY GPU, and a P100 is compute
    # capability 6.0 which the image's PyTorch (2.10/cu128) no longer builds
    # kernels for -- every launch dies with "no kernel image is available".
    # machine_shape pins it. Valid: NvidiaTeslaT4 / NvidiaTeslaP100 / Tpu1VmV38.
    "machine_shape": "NvidiaTeslaT4",
    "enable_internet": True,     # pip only; the dataset is mounted, not downloaded
    "dataset_sources": DATASET_SOURCES,
    "competition_sources": [],
    "kernel_sources": [],
    "model_sources": [],
}, indent=2), encoding="utf-8")

# Never let a generated notebook carry a literal key -- it only takes one
# accidental "make public" to publish it.
leaked = re.findall(r"api_key\s*=\s*[\"'][^\"']{8,}", NB.read_text(encoding="utf-8"))
assert not leaked, f"hardcoded key in the notebook: {leaked}"

print(f"{VDIR}")
print(f"  acra_train.ipynb      {len(cells)} cells ({len(blocks)} code)")
for i, t in enumerate(titles, 1):
    print(f"    cell {i}: {t.strip()}")
print(f"  kernel-metadata.json  {OWNER}/{SLUG}, gpu=on internet=on private=yes")
print(f"\n  kaggle kernels push -p {VDIR.relative_to(Path.cwd()) if VDIR.is_relative_to(Path.cwd()) else VDIR}")
