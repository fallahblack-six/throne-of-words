"""Builds the Persian art variants: same image, only the painted English text erased.

Reads data/config/art-text.json. For every text area it finds the actual letters (bright or gold pixels plus their dark
outline), and repaints only those pixels row by row from the art just beside them, so frames, buttons and colours stay.
Usage (from the web project folder): python3 tools/clean-art.py <path to the original approved art folder>
"""
import json, sys
import numpy as np
import cv2
from PIL import Image, ImageFilter

SRC = sys.argv[1] if len(sys.argv) > 1 else "public/assets/desktop"
OUT = "public/assets/desktop"
cfg = json.load(open("data/config/art-text.json", encoding="utf8"))

def erase(img, rect, gold=False, grow=4):
    """Repaints only the letter pixels inside rect (inpainting from the surrounding art); frames are never touched."""
    x0, y0, x1, y1 = rect
    a = np.array(img)
    f = a[y0:y1, x0:x1].astype(float); r, g, b = f[..., 0], f[..., 1], f[..., 2]
    lum = .3 * r + .59 * g + .11 * b
    sat = f.max(-1) - f.min(-1)
    m = (lum > 145) & (sat < 105)
    if gold: m |= (r > 190) & (g > 120) & (b < 150) & (lum > 140)
    m = cv2.dilate(m.astype(np.uint8) * 255, np.ones((2 * grow + 1, 2 * grow + 1), np.uint8))
    full = np.zeros(a.shape[:2], np.uint8); full[y0:y1, x0:x1] = m
    bgr = cv2.cvtColor(a, cv2.COLOR_RGB2BGR)
    out = cv2.inpaint(bgr, full, 9, cv2.INPAINT_TELEA)
    soft = cv2.GaussianBlur(out, (0, 0), 1.6)
    sel = cv2.GaussianBlur(full, (0, 0), 1.5)[..., None] / 255.0
    out = (out * (1 - sel) + soft * sel).astype(np.uint8)
    img.paste(Image.fromarray(cv2.cvtColor(out, cv2.COLOR_BGR2RGB)))

def letter_mask(f, grow=5):
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    lum = .3 * r + .59 * g + .11 * b
    sat = f.max(-1) - f.min(-1)
    m = ((lum > 145) & (sat < 105)) | ((r > 190) & (g > 120) & (b < 150) & (lum > 140))
    return cv2.dilate(m.astype(np.uint8), np.ones((2 * grow + 1, 2 * grow + 1), np.uint8)) > 0

def fill(img, rect):
    """Repaints the rect with the panel's own background: per row, the median colour of the non-letter pixels,
    smoothed vertically, with a soft horizontal shading taken from the rect's left/right thirds."""
    x0, y0, x1, y1 = rect
    a = np.array(img).astype(float)
    f = a[y0:y1, x0:x1]
    m = letter_mask(f)
    h, w = m.shape
    rows = np.zeros((h, 3)); third = []
    for part in (slice(0, w // 3), slice(w // 3, 2 * w // 3), slice(2 * w // 3, w)):
        col = np.zeros((h, 3))
        for y in range(h):
            ok = ~m[y, part]
            px = f[y, part][ok]
            col[y] = np.median(px, axis=0) if len(px) >= 3 else np.nan
        third.append(col)
    for col in third:  # fill rows with no clean pixels from the nearest clean row
        good = ~np.isnan(col[:, 0])
        if not good.any(): col[:] = np.nanmedian(np.vstack(third), axis=0)
        else:
            idx = np.arange(h)
            for c in range(3): col[:, c] = np.interp(idx, idx[good], col[good, c])
    k = 6
    sm = lambda v: np.array([np.pad(v, ((k, k), (0, 0)), mode="edge")[i:i + 2 * k + 1].mean(0) for i in range(h)])
    L, M, R = (sm(c) for c in third)
    t = np.linspace(0, 1, w)[None, :, None]
    left = L[:, None] * (1 - t * 2) + M[:, None] * (t * 2)
    right = M[:, None] * (2 - t * 2) + R[:, None] * (t * 2 - 1)
    patch = np.where(t < .5, left, right)
    a[y0:y1, x0:x1] = patch
    out = a.astype(np.uint8)
    blur = cv2.GaussianBlur(out, (0, 0), 1.0)
    mm = np.zeros(out.shape[:2], np.float32); mm[y0 - 2:y1 + 2, x0 - 2:x1 + 2] = 1
    mm = cv2.GaussianBlur(mm, (0, 0), 1.5)[..., None]
    img.paste(Image.fromarray((out * (1 - mm) + blur * mm).astype(np.uint8)))

def build(art, rects, out_name):
    img = Image.open(f"{SRC}/{art}.webp").convert("RGB")
    for r in rects:
        if isinstance(r, dict): (fill if r.get("mode") == "fill" else lambda i, q: erase(i, q, r.get("color") == "gold", 6 if r.get("mode") == "letters" else 4))(img, r["rect"])
        else: fill(img, r)
    img.save(f"{OUT}/{out_name}.webp", quality=90, method=6)

import os
ONLY=os.environ.get("ONLY")
for screen, c in cfg.items():
    if ONLY and screen not in ONLY.split(","): continue
    if screen.startswith("_"): continue
    live = c.get("live", [])
    text = list(c["text"]) + list(c.get("disc", []))
    for tile in c.get("tiles", []):
        x0, y0, x1, y1 = tile["rect"]; w, h = x1 - x0, y1 - y0
        text.append({"rect": [int(x0 + .33 * w), int(y0 + .2 * h), int(x1 - .07 * w), int(y1 - .17 * h)], "mode": "fill"})
    if live: build(c["art"], live, f"{c['art']}-en")
    build(c["art"], live + text, f"{c['art']}-fa")
    print("built", c["art"])
