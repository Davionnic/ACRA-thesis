"""Matched comparison: the SAME page, annotated under the old convention
(bench, acra-drei-v3) and the new one (train, acra-mary-andrei-raw).

Same image both times, so anything that differs is the annotation rule,
not the picture.
"""
import pathlib, re, statistics, collections

R = pathlib.Path(r"C:\Users\johna\OneDrive\Documents\Portfolio\ACRA")
NAMES = ["exclude-person", "roi-color", "roi-object", "roi-symbol", "roi-text"]


def stems(root):
    out = {}
    for f in root.rglob("labels/*.txt"):
        s = re.sub(r"\.rf\.[0-9a-f]+$", "", f.stem)
        s = re.sub(r"_(png|jpg|jpeg)$", "", s)
        out.setdefault(s, f)          # one file per page is enough
    return out


def boxes(path):
    per = collections.defaultdict(list)
    for line in path.read_text().split("\n"):
        p = line.split()
        if len(p) < 5:
            continue
        try:
            c = int(p[0]); w = float(p[3]); h = float(p[4])
        except ValueError:
            continue
        if 0 <= c < 5:
            per[c].append(w * h)
    return per


new = stems(R / "Kaggle/upload/acra-mary-andrei-raw")
old = stems(R / "Kaggle/clean/dreiv3")
shared = sorted(set(new) & set(old))

# per-page totals, so each page contributes once
area_new = collections.defaultdict(list)
area_old = collections.defaultdict(list)
cnt_new = collections.Counter()
cnt_old = collections.Counter()
pages_with = collections.Counter()

for s in shared:
    bn, bo = boxes(new[s]), boxes(old[s])
    for c in range(5):
        cnt_new[c] += len(bn.get(c, []))
        cnt_old[c] += len(bo.get(c, []))
        if bn.get(c) and bo.get(c):
            pages_with[c] += 1
            area_new[c].append(statistics.median(bn[c]))
            area_old[c].append(statistics.median(bo[c]))

print(f"Matched pages: {len(shared)}\n")
hdr = (f"{'class':16}{'NEW area%':>11}{'OLD area%':>11}{'ratio':>8}"
       f"{'NEW boxes':>11}{'OLD boxes':>11}{'box ratio':>11}{'pages':>7}")
print(hdr)
print("-" * len(hdr))
for c, nm in enumerate(NAMES):
    if not area_new[c]:
        print(f"{nm:16}{'-':>11}{'-':>11}{'-':>8}{cnt_new[c]:>11}{cnt_old[c]:>11}{'-':>11}{0:>7}")
        continue
    mn = statistics.median(area_new[c]) * 100
    mo = statistics.median(area_old[c]) * 100
    br = cnt_new[c] / cnt_old[c] if cnt_old[c] else float("nan")
    print(f"{nm:16}{mn:>11.4f}{mo:>11.4f}{mn/mo:>8.2f}"
          f"{cnt_new[c]:>11}{cnt_old[c]:>11}{br:>11.2f}{pages_with[c]:>7}")

print("""
area ratio  < 1.00 : the NEW boxes are TIGHTER on the same page
box ratio   < 1.00 : the NEW pass drew FEWER boxes of that class

Best case for a perfectly centred tight prediction against a loose answer key,
IoU equals the area ratio. mAP50-95 averages IoU thresholds .50 .55 ... .95,
so a class at ratio r scores zero on every threshold above r.""")

print(f"\n{'class':16}{'best IoU':>10}{'of 10 thresholds passed':>26}")
print("-" * 52)
for c, nm in enumerate(NAMES):
    if not area_new[c]:
        continue
    r = statistics.median(area_new[c]) / statistics.median(area_old[c])
    r = min(r, 1.0)
    passed = sum(1 for t in [0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90, 0.95] if r >= t)
    print(f"{nm:16}{r:>10.2f}{passed:>26}")
