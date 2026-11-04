"""Browser adapter for the pinned deployed correction pipeline."""
import io
import json
import math
import sys
from concurrent.futures import Future
from types import SimpleNamespace

import numpy as np
from PIL import Image, ImageOps
import pipeline
import pipeline.segmentation as segmentation

# Some helpers use this import spelling. Share the same module state.
sys.modules['pipeline.__init__'] = pipeline


class SequentialExecutor:
    def __init__(self, max_workers=None):
        pass

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def submit(self, fn, *args, **kwargs):
        result = Future()
        try:
            result.set_result(fn(*args, **kwargs))
        except Exception as exc:
            result.set_exception(exc)
        return result


pipeline.ThreadPoolExecutor = SequentialExecutor
segmentation.ThreadPoolExecutor = SequentialExecutor


class BrowserSession:
    def get_inputs(self):
        return [SimpleNamespace(name='images', shape=[1, 3, 1280, 1280])]

    def get_modelmeta(self):
        return SimpleNamespace(custom_metadata_map={'names': repr({
            0: 'exclude-person', 1: 'roi-color', 2: 'roi-object',
            3: 'roi-symbol', 4: 'roi-text',
        })})

    def run(self, outputs, inputs):
        blob = inputs['images']
        if not np.array_equal(blob, prepared_blob):
            raise ValueError('Detector input changed between browser stages.')
        return [raw_output]


segmentation.resolve_seg_model = lambda explicit=None: 'browser-v124'
segmentation._load_model = lambda path: BrowserSession()


def save_png(array, path):
    Image.fromarray(array).save(path, format='PNG')


def prepare_input():
    global original, prepared_blob
    with Image.open('/work/input') as image:
        if image.width * image.height > 40_000_000:
            raise ValueError('This image is too large. Choose an image under 40 megapixels.')
        image = ImageOps.exif_transpose(image).convert('RGB')
        image.thumbnail((1920, 1920), Image.Resampling.LANCZOS)
        original = np.array(image, dtype=np.uint8)
    h, w = original.shape[:2]
    if h * w > 1_500_000:
        scale = math.sqrt(1_500_000 / (h * w))
        proc = pipeline._resize_rgb_uint8(original,
            (max(1, int(w * scale)), max(1, int(h * scale))), Image.Resampling.BOX)
    else:
        proc = original
    prepared_blob = segmentation._preprocess(proc, 1280)[0]
    prepared_blob.tofile('/work/tensor.bin')
    return json.dumps({'width': w, 'height': h})


def finish_input(raw_values, shape, severity, progress, confidence=0.45, soft_edge=8.0):
    global raw_output
    raw_output = np.asarray(raw_values.to_py(), dtype=np.float32).reshape(shape.to_py())
    corrected, raw = pipeline.run_full_pipeline(
        original, float(severity), 'deutan', seg_model='browser-v124',
        seg_conf=float(confidence), seg_soft=float(soft_edge), max_proc_pixels=1_500_000,
        progress_callback=lambda percent, title, detail: progress(percent, title),
    )
    boxes = raw['yolo_boxes']
    fields = {
        'delta_e_improvement': 'de_improvement', 'de_before_mean': 'de_before_mean',
        'de_after_mean': 'de_after_mean', 'conflict_resolution_rate': 'conflict_resolution_rate',
        'naturalness_preservation': 'naturalness_preservation', 'auto_clusters': 'auto_clusters',
        'conflicts_found': 'n_conflicts_total', 'already_accessible': 'already_accessible',
        'pass_de_improvement': 'pass_de_improvement', 'pass_resolution_rate': 'pass_resolution_rate',
        'pass_naturalness': 'pass_naturalness', 'conflict_diagnostics': 'conflict_diagnostics',
    }
    metrics = {target: raw[source] for target, source in fields.items() if source in raw}
    metrics['boxes_detected'] = len(boxes)
    save_png(original, '/work/original.png')
    save_png(corrected, '/work/corrected.png')
    for name, image in [('simulated-original', original), ('simulated-corrected', corrected)]:
        sim = pipeline.simulate_cvd(pipeline._srgb_to_linear_f32(image), float(severity), 'deutan')
        save_png(np.rint(np.clip(sim, 0, 1) * 255).astype(np.uint8), '/work/' + name + '.png')
    raw_output = None
    return json.dumps({'metrics': metrics, 'boxes': boxes}, default=lambda value: value.item(), allow_nan=False)
