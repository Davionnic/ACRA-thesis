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
# To ship a different model, change MODEL_FILE.
#
# 2026-09-09: shipping acra_codebest_640_fixednames.onnx on John's instruction,
# with the numbers stated first and the choice made anyway. Recorded here so
# nobody "fixes" it later thinking it was an accident. Re-measured the same day
# on the 50-image bench in Kaggle/bench:
#
#     model                            imgsz  mAP50   precision  recall
#     acra_v27_640                      640   0.8555  0.8891     0.7867
#     acra_v17_1536                    1536   0.8205  0.8132     0.7874
#     acra_codebest_640_fixednames      640   0.1263  0.1478     0.1756
#
# code-best is a yolov8n (~3M parameters) where the others are yolov8m. Use the
# _fixednames export and never best.pt directly -- see the CLASS NAMES note
# below for what its embedded names do.
#
# 2026-09-09: acra_v27_640.onnx was tried in production and REVERTED the same
# day -- the swap was not asked for. It stays uploaded to the model repo and the
# numbers below stand, so shipping it later is one line and no re-upload. This
# is a decision about when to change production, not about which model is
# better.
#
# What v27 is: the export from the Kaggle
# run Kaggle marked FAILED -- training finished and the weights were fine, the
# notebook file was too big to save afterwards, so the outputs zip came back
# empty and the run looked dead. The weights were pulled from the kernel-output
# API instead. MEASURED on the same 50-image bench as everything else:
#
#     model         imgsz  mAP50   precision  recall  2-thread
#     acra_v27_640   640   0.8555  0.8891     0.7867  0.549 s
#     acra_v17_1536 1536   0.8205  0.8132     0.7874  3.201 s
#
# Better AND ~6x faster, which is not the usual trade. Checked through the real
# server pipeline on 20 test images: v27 finds MORE of every class, including
# 8 exclude-person against v17's 6 -- and that is the class that stops a face
# being recoloured, so more of it is the direction that matters.
#
# Both exports carry the canonical class order in their ONNX metadata
# (exclude-person, roi-color, roi-object, roi-symbol, roi-text) and both take a
# 640/1536 fixed input that segmentation.py reads off the model, so this swap
# needs no code change. Verify with onnxruntime get_modelmeta() before shipping
# any replacement -- see the CLASS NAMES note below for what goes wrong.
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
# Selected v124 export. Pin both repository revision and bytes for reproducible builds.
# Rollback: restore the previous Dockerfile model download block.
ARG MODEL_FILE=acra_v124_1280.onnx
ARG MODEL_REVISION=1fe77c2a04023b2ebcbb46d8d53bf7ec9b279005
ARG MODEL_SHA256=c490ef3fa87ce41d77aa36e17ae2ad7e0a4e47f3c5420cb4add22f42a4b1ae59
RUN wget -q "https://huggingface.co/Zeref8425/acra-models/resolve/${MODEL_REVISION}/${MODEL_FILE}" \
    -O "code/${MODEL_FILE}" \
    && echo "${MODEL_SHA256}  code/${MODEL_FILE}" | sha256sum -c -
ENV SEG_MODEL_PATH=/app/code/acra_v124_1280.onnx

# Runtime directories for job images and SQLite (ephemeral on free tier)
RUN mkdir -p code/static/jobs code/static/test-runs

# Hugging Face Spaces requires port 7860
ENV PORT=7860
EXPOSE 7860

CMD ["sh", "-c", "cd code && uvicorn main:app --host 0.0.0.0 --port ${PORT}"]
