"""Serve the viewer, and run a model on an uploaded image on demand.

The static-file server could not do uploads: running a detector needs Python,
so the page POSTs the image bytes here and gets boxes back as JSON.

    Kaggle/bench/.venv/Scripts/python.exe Kaggle/bench/serve.py
    open http://127.0.0.1:8011/viewer.html
"""
from __future__ import annotations

import io, json, sys, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse, parse_qs

BENCH = Path(__file__).resolve().parent
sys.path.insert(0, str(BENCH))
from compare_models import CANDIDATES, CLASSES, ROOT, model_imgsz, THREADS

PORT = 8011
MAX_UPLOAD = 25 * 1024 * 1024      # refuse anything daft before reading it
CONF = 0.05                        # low floor; the page's slider does the filtering
_loaded: dict[str, tuple] = {}     # name -> (model, imgsz); loading a 1536 model is slow


def get_model(name: str):
    if name not in _loaded:
        rel = CANDIDATES.get(name)
        if not rel:
            raise KeyError(name)
        from ultralytics import YOLO
        import torch
        torch.set_num_threads(THREADS)
        path = ROOT / rel
        _loaded[name] = (YOLO(str(path), task="detect"), model_imgsz(path))
    return _loaded[name]


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(BENCH), **kw)

    def log_message(self, fmt, *args):
        pass                                    # the page polls; keep the console readable

    def end_headers(self):
        # Never let the browser cache anything from this dev server. Editing
        # viewer.html and reloading used to serve the OLD javascript from cache,
        # which looked exactly like the edit having no effect -- an hour was
        # spent debugging working code because the browser never fetched it.
        # results.json goes stale the same way after every scoring run.
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def _json(self, code: int, payload: dict) -> None:
        body = json.dumps(payload).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if urlparse(self.path).path == "/models":
            return self._json(200, {"models": list(CANDIDATES), "classes": CLASSES})
        return super().do_GET()

    def do_POST(self):
        url = urlparse(self.path)
        if url.path != "/predict":
            return self._json(404, {"error": "not found"})

        name = (parse_qs(url.query).get("model") or [""])[0]
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > MAX_UPLOAD:
            return self._json(400, {"error": f"bad upload size {length}"})

        raw = self.rfile.read(length)
        try:
            model, imgsz = get_model(name)
        except KeyError:
            return self._json(400, {"error": f"unknown model {name!r}"})

        try:
            from PIL import Image
            img = Image.open(io.BytesIO(raw)).convert("RGB")
            t = time.perf_counter()
            r = model.predict(img, imgsz=imgsz, conf=CONF, device="cpu", verbose=False)[0]
            took = time.perf_counter() - t
        except Exception as e:
            return self._json(500, {"error": f"{type(e).__name__}: {e}"})

        w, h = img.size
        boxes = []
        for b in r.boxes:
            x1, y1, x2, y2 = (float(v) for v in b.xyxy[0])
            # normalised 0-1 so the page can draw them at any display size
            boxes.append([int(b.cls), round(float(b.conf), 4),
                          round(x1 / w, 5), round(y1 / h, 5),
                          round(x2 / w, 5), round(y2 / h, 5)])
        return self._json(200, {"boxes": boxes, "imgsz": imgsz,
                                "seconds": round(took, 3), "width": w, "height": h})


if __name__ == "__main__":
    print(f"serving {BENCH}")
    print(f"open http://127.0.0.1:{PORT}/viewer.html")
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
