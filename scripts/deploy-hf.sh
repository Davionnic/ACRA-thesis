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

# WHAT GETS PUSHED: a whitelist, not a blacklist.
#
# This used to strip a hardcoded list of big files out of a full-repo snapshot,
# and it broke the moment anything new was added -- the narration MP3s stopped
# the 2026-09-09 deploy even though they are only ~60 KB each, because HF wants
# some file types through LFS and declines them as plain blobs. Chasing that
# with a longer strip list is a losing game.
#
# The Dockerfile only ever does `COPY code/`, so the Space needs exactly three
# things: the backend, the Dockerfile that builds it, and README.md, whose
# front-matter is what tells HF this is a Docker Space. Nothing else in the
# repo can break a deploy now, whatever anyone adds.
KEEP=(
  "code"
  "Dockerfile"
  "README.md"
)

START_BRANCH="$(git rev-parse --abbrev-ref HEAD)"

if [ -n "$(git status --porcelain)" ]; then
  echo "Working tree is dirty. Commit or stash first." >&2
  exit 1
fi

git checkout -q --orphan "$BRANCH"
git reset -q                     # start from nothing staged
git add -- "${KEEP[@]}"

# The 100 MB detection model is gitignored, so `git add code` never picks it up
# -- the Dockerfile wgets it from the HF model repo at build time instead.
# Assert that rather than trust it: a stray tracked binary here is the one thing
# the remote hook will reject, and it is much cheaper to find out locally.
BIG="$(git diff --cached --name-only -z | xargs -0 -I{} sh -c 'test -f "{}" && find "{}" -size +500k' 2>/dev/null || true)"
if [ -n "$BIG" ]; then
  echo "Refusing to push -- these are over 500 KB and HF will reject them:" >&2
  echo "$BIG" >&2
  git checkout -q -f "$START_BRANCH"
  git branch -D "$BRANCH" >/dev/null
  exit 1
fi

echo "Shipping $(git diff --cached --name-only | wc -l) files."

git commit -q -m "Deploy backend snapshot"

# `set -e` would exit right here on a rejected push, leaving the shell parked on
# the orphan branch with a half-built index -- which is exactly how a later
# commit ended up on a throwaway branch instead of main, and how an untracked
# copy of the tutorial video was left lying in the working tree. Catch the
# failure, clean up, then report it.
if ! git push -f hf "$BRANCH:main"; then
  git checkout -q -f "$START_BRANCH"
  git branch -D "$BRANCH" >/dev/null
  echo "Push rejected -- back on $START_BRANCH, nothing left behind." >&2
  exit 1
fi

git checkout -q -f "$START_BRANCH"
git branch -D "$BRANCH" >/dev/null

echo
echo "Pushed. The Space rebuilds on its own -- takes a few minutes."
echo "Check it with:"
echo "  curl -s https://acra-thesis-acra-backend.hf.space/health"
