#!/usr/bin/env bash
# Push the backend to the Hugging Face Space.
#
# WHY THIS EXISTS: HF runs a pre-receive hook that rejects any blob over about
# 500 KB, and it scans the WHOLE history of the branch you push, not just the
# tip. So `git push hf main` fails forever once one big file has ever been
# committed -- deleting it in a later commit does not help.
#
# The fix is an ORPHAN branch: a branch with no parents at all, holding one
# commit that is a snapshot of the current tree minus the big files. Nothing
# for the hook to find.
#
# Run from the repo root:  bash scripts/deploy-hf.sh
set -euo pipefail

BRANCH="hf-deploy-$(date +%s)"   # unique, so a leftover branch never collides

# Files that live in the repo but must not reach the Space. The model is
# downloaded by the Dockerfile at build time; the video and CVs are frontend
# and paperwork the backend never serves.
STRIP=(
  "code/acra_medium_v7_best.onnx"
  "code/best.pt"
  "about-info/karylle.png"
  "docs/reviews/2026-09-01-reviewer-questions.pdf"
  "public/media/acra-how-to.mp4"
)

START_BRANCH="$(git rev-parse --abbrev-ref HEAD)"

if [ -n "$(git status --porcelain)" ]; then
  echo "Working tree is dirty. Commit or stash first." >&2
  exit 1
fi

git checkout -q --orphan "$BRANCH"
git add -A

for f in "${STRIP[@]}"; do
  # `git rm --cached` on several paths at once aborts entirely if ANY of them
  # is untracked, so this has to go one file at a time.
  git rm -q --cached "$f" 2>/dev/null || true
done

git commit -q -m "Deploy backend snapshot"

# Fail loudly if anything oversized survived, rather than letting the remote
# hook be the thing that finds out.
BIG="$(git ls-files -z | xargs -0 -I{} sh -c 'test -f "{}" && find "{}" -size +500k' 2>/dev/null || true)"
if [ -n "$BIG" ]; then
  echo "Refusing to push -- these are over 500 KB and HF will reject them:" >&2
  echo "$BIG" >&2
  git checkout -q -f "$START_BRANCH"
  git branch -D "$BRANCH" >/dev/null
  exit 1
fi

git push -f hf "$BRANCH:main"

git checkout -q -f "$START_BRANCH"
git branch -D "$BRANCH" >/dev/null

echo
echo "Pushed. The Space rebuilds on its own -- takes a few minutes."
echo "Check it with:"
echo "  curl -s https://acra-thesis-acra-backend.hf.space/health"
