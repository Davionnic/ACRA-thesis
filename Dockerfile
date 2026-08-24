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
