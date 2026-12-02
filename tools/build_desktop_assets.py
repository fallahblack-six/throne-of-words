#!/usr/bin/env python3
"""Builds the desktop menu / loading art from the approved reference images.

Inputs : design/reference/menu-reference.png, design/reference/loading-reference.png (1672x941)
Outputs: web/public/assets/desktop/*.webp

The reference UI that is rebuilt as real HTML (buttons, top icons, plates, loading bar, texts) is
inpainted away from the background art; icons are cut out as transparent sprites.
Characters, castle, logo, emblem, chest and badge stay as scenery in the background.
"""
import cv2, numpy as np
from PIL import Image

REF = "design/reference/"
OUT = "web/public/assets/desktop/"

def load(name): return cv2.cvtColor(cv2.imread(REF + name), cv2.COLOR_BGR2RGB)
def save_webp(arr, name, q=88, lossless=False):
    Image.fromarray(arr).save(OUT + name, "WEBP", quality=q, lossless=lossless, method=6)

def inpaint(img, mask, radius=6):
    m = (mask > 0).astype(np.uint8) * 255
    return cv2.cvtColor(cv2.inpaint(cv2.cvtColor(img, cv2.COLOR_RGB2BGR), m, radius, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB)

def fill_rows(img, core, outer, margin=14, smooth=12):
    """Fill `core` (fully replaced) by blending, row by row, the colours just left and right of the `outer` box.
    The band between `outer` and `core` fades the fill into the untouched picture (no visible edge)."""
    ox0, oy0, ox1, oy1 = outer
    cx0, cy0, cx1, cy1 = core
    out = img.copy().astype(np.float32)
    w = ox1 - ox0
    t = np.linspace(0, 1, w)[None, :, None]
    t = t * t * (3 - 2 * t)
    for y in range(oy0, oy1):
        ya, yb = max(0, y - smooth), min(img.shape[0], y + smooth + 1)
        L = img[ya:yb, ox0 - margin:ox0 - 2].reshape(-1, 3).mean(0)
        R = img[ya:yb, ox1 + 2:ox1 + margin].reshape(-1, 3).mean(0)
        out[y, ox0:ox1] = L[None, :] * (1 - t[0]) + R[None, :] * t[0]
    reg = cv2.GaussianBlur(out[oy0:oy1, ox0:ox1], (0, 0), 14)
    reg += np.random.default_rng(1).normal(0, 2.2, reg.shape)
    ys = np.arange(oy0, oy1)[:, None].astype(np.float32)
    xs = np.arange(ox0, ox1)[None, :].astype(np.float32)
    def ramp(v, o, c):  # 0 at the outer edge, 1 at the core edge (c == o means a hard edge)
        return np.ones_like(v) if c == o else np.clip((v - o) / (c - o), 0, 1)
    ax = np.minimum(ramp(xs, ox0, cx0), ramp(-xs, -ox1, -cx1))
    ay = np.minimum(ramp(ys, oy0, cy0), ramp(-ys, -oy1, -cy1))
    a = np.minimum(ax, ay)
    a = (a * a * (3 - 2 * a))[..., None]
    out[oy0:oy1, ox0:ox1] = reg * a + img[oy0:oy1, ox0:ox1].astype(np.float32) * (1 - a)
    return np.clip(out, 0, 255).astype(np.uint8)

def rect(mask, x0, y0, x1, y1, pad=0):
    mask[max(0, y0 - pad):y1 + pad, max(0, x0 - pad):x1 + pad] = 255

# ---------- geometry of the reference (pixels in the 1672x941 image) ----------
BUTTONS = {  # name: (x0, y0, x1, y1)
    "play": (592, 290, 1078, 386),
    "r1": (546, 392, 830, 450), "r2": (838, 392, 1124, 450),
    "r3": (546, 456, 830, 514), "r4": (838, 456, 1124, 514),
    "r5": (546, 520, 830, 578), "r6": (838, 520, 1124, 578),
    "r7": (546, 584, 830, 642), "r8": (838, 584, 1124, 642),
    "online": (598, 654, 1076, 722), "more": (598, 726, 1076, 792), "how": (598, 796, 1076, 868),
}
TOP_X = [1204, 1301, 1399, 1496, 1593]
JOIN_PLATE = (168, 802, 497, 896)

# ---------- menu background ----------
menu = load("menu-reference.png")
mask = np.zeros(menu.shape[:2], np.uint8)
for cx in TOP_X:
    cv2.circle(mask, (cx, 55), 44, 255, -1)
    rect(mask, cx - 48, 84, cx + 48, 110)
rect(mask, *JOIN_PLATE)
menu_clean = fill_rows(menu, core=(544, 292, 1128, 870), outer=(500, 280, 1172, 912))
menu_clean = inpaint(menu_clean, mask, 7)
save_webp(menu_clean, "menu-bg.webp", 88)

# ---------- sprites cut from the menu reference ----------
def keyed(cx, cy, w, h, lo=24, hi=72):
    """Crop a sprite and key out its (vertically graded) background: per row, the background colour is
    interpolated between the leftmost and rightmost pixels of that row."""
    x0, y0 = cx - w // 2, cy - h // 2
    c = menu[y0:y0 + h, x0:x0 + w].astype(np.float32)
    L = c[:, :3].mean(1); R = c[:, -3:].mean(1)
    t = np.linspace(0, 1, w)[None, :, None]
    bg = L[:, None, :] * (1 - t) + R[:, None, :] * t
    d = np.linalg.norm(c - bg, axis=2)
    a = np.clip((d - lo) / (hi - lo), 0, 1)
    a = a * a * (3 - 2 * a)
    yy, xx = np.mgrid[0:h, 0:w]
    r = np.hypot(xx - w / 2, yy - h / 2) / (min(w, h) / 2)
    a *= np.clip((1.0 - r) / 0.12, 0, 1)
    return np.dstack([c.astype(np.uint8), (a * 255).astype(np.uint8)])

def round_sprite(cx, cy, r):
    s = 2 * r
    c = menu[cy - r:cy + r, cx - r:cx + r]
    yy, xx = np.mgrid[0:s, 0:s]
    a = np.clip((r - 0.5 - np.hypot(xx - r + .5, yy - r + .5)) / 1.5, 0, 1)
    return np.dstack([c, (a * 255).astype(np.uint8)])

def save_rgba(arr, name): Image.fromarray(arr, "RGBA").save(OUT + name, "WEBP", lossless=True, method=6)

ROOM_ICONS = {"crown": (609, 421), "rook": (902, 421), "diamond": (610, 485), "cards": (902, 485),
              "star": (609, 550), "dice": (902, 550), "trophy": (609, 614), "puzzle": (902, 614)}
for n, (cx, cy) in ROOM_ICONS.items(): save_rgba(keyed(cx, cy, 44, 44), f"icon-{n}.webp")
for n, (cx, cy, sz) in {"swords": (712, 340, 78), "flags": (713, 688, 56), "gamepad": (712, 759, 56), "book": (712, 832, 56)}.items():
    save_rgba(keyed(cx, cy, sz, sz), f"icon-{n}.webp")
for n, cx in zip(["language", "settings", "stats", "achievements", "exit"], TOP_X):
    save_rgba(keyed(cx, 55, 46, 46, 14, 50), f"top-{n}.webp")

# ---------- loading background ----------
ld = load("loading-reference.png")
m2 = np.zeros(ld.shape[:2], np.uint8)
def text_mask(box, thr_lum=150, dil=5):
    x0, y0, x1, y1 = box
    sub = ld[y0:y1, x0:x1].astype(int)
    lum = sub.mean(2)
    t = (lum > thr_lum).astype(np.uint8) * 255
    t = cv2.dilate(t, np.ones((dil * 2 + 1, dil * 2 + 1), np.uint8))
    m2[y0:y1, x0:x1] = np.maximum(m2[y0:y1, x0:x1], t)
text_mask((700, 668, 990, 735), 205, 4)                        # "Loading..."
text_mask((520, 842, 1110, 894), 170, 4)                       # tip line + bulb
ld_clean = inpaint(ld, m2, 5)
ld_clean = fill_rows(ld_clean, core=(326, 736, 1346, 836), outer=(326, 736, 1346, 836))
save_webp(ld_clean, "loading-bg.webp", 88)
print("done")
