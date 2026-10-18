import sys, os, csv, json
sys.path.insert(0, '/workspace/acra_sistant/snap/code')
import numpy as np
from PIL import Image, ImageOps
from pipeline import run_full_pipeline
variant = sys.argv[1]; os.environ['ACRA_FIX'] = variant
tag = sys.argv[2] if len(sys.argv)>2 else ''
traces={}
M='/workspace/acra_sistant/acra-v79-stage1-best.onnx'
T='/workspace/ACRA_test_set_final'
rows=[]
for r in csv.DictReader(open(T+'/manifest.csv')):
    im=ImageOps.exif_transpose(Image.open(T+'/'+r['file'])).convert('RGB')
    if max(im.size)>1920: im.thumbnail((1920,1920),Image.Resampling.LANCZOS)
    _,m=run_full_pipeline(np.array(im,dtype=np.uint8),1.0,'deutan',seg_model=M,seg_conf=0.45,seg_soft=float(os.environ.get('SEG_SOFT','8.0')),seg_imgsz=1280,max_proc_pixels=1_500_000)
    d=m.get('conflict_diagnostics',{})
    rows.append(dict(variant=variant,filename=os.path.basename(r['file']),group=r['group'],regions=len(m.get('yolo_boxes',[])),clusters=m.get('auto_clusters'),
      conflicts=m['n_conflicts_total'],resolved=m['n_conflicts_resolved'],rate=round(m['conflict_resolution_rate'],4),
      de_before=round(m['de_before_mean'],3),de_after=round(m['de_after_mean'],3),de_impr=round(m['de_improvement'],3),
      naturalness=round(m['naturalness_preservation'],3),new_conflicts=len(d.get('new_pairs',[])),
      unresolved=';'.join(f'{a}-{b}' for a,b in d.get('unresolved_pairs',[])),
      pass_de=m['pass_de_improvement'],pass_res=m['pass_resolution_rate'],pass_nat=m['pass_naturalness'],
      fallback_choice=m.get('fallback_choice',''),boxes=';'.join(f"{b['class']}:{b['conf']}" for b in m.get('yolo_boxes',[]))))
    traces[os.path.basename(r['file'])]=m.get('center_trace')
    print(rows[-1],flush=True)
w=csv.DictWriter(open(f'v3/res_{variant}{tag}.csv','w',newline=''),fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)

json.dump(traces,open(f'v3/trace_{variant}{tag}.json','w'),indent=1)
