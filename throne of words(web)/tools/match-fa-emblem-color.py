"""Makes the gold of the Persian letter emblems match the gold of the category emblems.

Per colour channel, the gold pixels of every Persian emblem are histogram-matched to the gold pixels of the 10 category
emblems (the approved look). Purple (base, gems) and transparency are left as they are. Shape and size never change.
Run from the web project folder: python3 tools/match-fa-emblem-color.py
"""
import glob
import numpy as np
from PIL import Image

def gold_mask(a):
    r, g, b = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int)
    return (a[..., 3] > 200) & (r > 110) & (r > b * 1.5) & (g > b * 1.1)

ref = []
for p in sorted(glob.glob("public/assets/categories/*.png")):
    a = np.array(Image.open(p).convert("RGBA")); ref.append(a[gold_mask(a)][:, :3])
ref = np.concatenate(ref).astype(np.uint8)
ref_sorted = [np.sort(ref[:, c]) for c in range(3)]

def match(chan, ref_sorted_c):
    """Map values of chan so that its distribution equals the reference distribution."""
    order = np.argsort(chan, kind="stable")
    q = (np.arange(len(chan)) + 0.5) / len(chan)
    target = np.interp(q, (np.arange(len(ref_sorted_c)) + 0.5) / len(ref_sorted_c), ref_sorted_c)
    out = np.empty(len(chan), np.float32); out[order] = target
    return out

for p in sorted(glob.glob("public/assets/letters/fa/*.png")):
    im = Image.open(p).convert("RGBA"); a = np.array(im)
    m = gold_mask(a)
    if m.sum() < 500: continue
    px = a[m][:, :3].astype(np.float32)
    new = np.stack([match(px[:, c], ref_sorted[c]) for c in range(3)], 1)
    # keep each pixel's own light/dark detail: blend half-way between its old and matched value only in the mean
    a[m, :3] = np.clip(new, 0, 255).astype(np.uint8)
    Image.fromarray(a, "RGBA").save(p, optimize=True)
print("done")
