FROM python:3.12-slim

# System libs needed by Pillow, OpenCV, ONNX Runtime, and NumPy
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1 \
    libglib2.0-0 \
    libgomp1 \
    wget \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python deps before copying source (layer cache)
COPY code/requirements.txt code/requirements.txt
RUN pip install --no-cache-dir -r code/requirements.txt

# Copy application source
COPY code/ code/

# Download the ONNX detection model at build time. Keeps the Space repo light:
# HF rejects binaries in a plain git push, so the model cannot live in this repo.
#
# Source is a HF MODEL REPO, not GitHub. The GitHub repo is private, so an
# anonymous wget there returns 404 and the build dies on this exact line
# (wget exit code 8 = server issued an error response). That is what broke the
# 2026-08-24 build. A model repo is public, has no 10 MiB git limit, and
# swapping models later is one line.
#
# To ship a different model, change MODEL_FILE. acra_v17_1536.onnx is the 1536px
# model: better on exclude-person, roughly 2x slower on cpu-basic.
#
# 2026-09-08: switched to code-best on John's instruction, then switched back to
# acra_v17_1536.onnx the same day. MEASURED on the 50-image local bench, so the
# reason is on the record: code-best scores mAP50 0.2168 against v17's 0.8205 --
# it is a yolov8n (~3M parameters) at 640px where v17 is a yolov8m at 1536px.
# docs/MODEL-REGRESSION.md carries the full scoreboard and says to keep v17.
#
# CLASS NAMES -- only applies to code-best, kept here for whoever ships it next.
# best.pt ships names in the order
#   roi-object, roi-text, roi-color, roi-symbol, exclude-person
# but the andrei-v2 640 exports it trained on use the CANONICAL order
#   exclude-person, roi-color, roi-object, roi-symbol, roi-text
# Proved by measurement: scoring against canonical labels gives mAP50 0.2168,
# while remapping the labels into the stored-names order gives 0.1263. If the
# stored names were right, remapping would have IMPROVED it. So the weights
# predict canonical and the embedded names are simply wrong.
#
# main.py's _map_class() resolves classes by NAME, so shipping the stored names
# would mislabel four of five classes. The uploaded ONNX therefore has its
# names overwritten to canonical before export. Do not re-export from best.pt
# without redoing that.
#
# To ship code-best again: set this to acra_codebest_640_fixednames.onnx.
ARG MODEL_FILE=acra_v17_1536.onnx
RUN wget -q "https://huggingface.co/Zeref8425/acra-models/resolve/main/${MODEL_FILE}" \
    -O code/acra_medium_v7_best.onnx \
    && test -s code/acra_medium_v7_best.onnx

# Runtime directories for job images and SQLite (ephemeral on free tier)
RUN mkdir -p code/static/jobs code/static/test-runs

# Hugging Face Spaces requires port 7860
ENV PORT=7860
EXPOSE 7860

CMD ["sh", "-c", "cd code && uvicorn main:app --host 0.0.0.0 --port ${PORT}"]
