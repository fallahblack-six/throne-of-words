"""Achievements art from the approved reference (assets/reference/achievements-reference.png, 1672x941).

Output public/assets/desktop/achievements-bg.webp: the reference with every changing text/value painted out
(title, balances, card names, descriptions, progress, bars, rewards, status buttons, Back word), so all of it is drawn live
in both languages. Card icons, frames, logo and castle stay exactly as approved.
Sprites public/assets/achievements/{coin,diamond}.png are cut from the same reference.
Run from the web project folder: python3 tools/build-achievements-art.py
"""
import numpy as np, cv2
from PIL import Image

REF = "assets/reference/achievements-reference.png"
img = Image.open(REF).convert("RGB")
orig = np.array(img)
a = orig.astype(float)

def letter_mask(f, grow=5):
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    lum = .3 * r + .59 * g + .11 * b
    sat = f.max(-1) - f.min(-1)
    m = ((lum > 145) & (sat < 105)) | ((r > 190) & (g > 120) & (b < 150) & (lum > 140))
    return cv2.dilate(m.astype(np.uint8), np.ones((2 * grow + 1, 2 * grow + 1), np.uint8)) > 0

def feather(x0, y0, x1, y1, out):
    blur = cv2.GaussianBlur(out, (0, 0), 1.0)
    mm = np.zeros(out.shape[:2], np.float32); mm[y0 - 2:y1 + 2, x0 - 2:x1 + 2] = 1
    mm = cv2.GaussianBlur(mm, (0, 0), 1.5)[..., None]
    return out * (1 - mm) + blur * mm

def fill_letters(rect):
    """Repaint a plain plate: per row, the median colour of the non-letter pixels (3 horizontal thirds)."""
    global a
    x0, y0, x1, y1 = rect
    f = a[y0:y1, x0:x1]; m = letter_mask(f); h, w = m.shape
    third = []
    for part in (slice(0, w // 3), slice(w // 3, 2 * w // 3), slice(2 * w // 3, w)):
        col = np.zeros((h, 3))
        for y in range(h):
            px = f[y, part][~m[y, part]]
            col[y] = np.median(px, axis=0) if len(px) >= 3 else np.nan
        third.append(col)
    for col in third:
        good = ~np.isnan(col[:, 0]); idx = np.arange(h)
        if not good.any(): col[:] = np.nanmedian(np.vstack(third), axis=0)
        else:
            for c in range(3): col[:, c] = np.interp(idx, idx[good], col[good, c])
    k = 5
    sm = lambda v: np.array([np.pad(v, ((k, k), (0, 0)), mode="edge")[i:i + 2 * k + 1].mean(0) for i in range(h)])
    L, M, R = (sm(c) for c in third)
    t = np.linspace(0, 1, w)[None, :, None]
    left = L[:, None] * (1 - t * 2) + M[:, None] * (t * 2)
    right = M[:, None] * (2 - t * 2) + R[:, None] * (t * 2 - 1)
    a[y0:y1, x0:x1] = np.where(t < .5, left, right)
    a = feather(x0, y0, x1, y1, a.astype(np.uint8)).astype(float)

def fill_margins(rect, lcols, rcols):
    """Repaint a whole panel area from the plain card colour at its left/right margins (no letters, bars or buttons survive)."""
    global a
    x0, y0, x1, y1 = rect
    h, w = y1 - y0, x1 - x0
    L = np.median(a[y0:y1, lcols[0]:lcols[1]], axis=1); R = np.median(a[y0:y1, rcols[0]:rcols[1]], axis=1)
    k = 4
    sm = lambda v: np.array([np.pad(v, ((k, k), (0, 0)), mode="edge")[i:i + 2 * k + 1].mean(0) for i in range(len(v))])
    L, R = sm(L), sm(R)
    t = np.linspace(0, 1, w)[None, :, None]
    a[y0:y1, x0:x1] = L[:, None] * (1 - t) + R[:, None] * t
    a = feather(x0, y0, x1, y1, a.astype(np.uint8)).astype(float)

COLS = [(262, 598), (620, 947), (970, 1298), (1321, 1648)]
ROWS = [dict(plaque=(303, 340), body=(352, 528), bottom=540), dict(plaque=(697, 733), body=(742, 903), bottom=914)]

# --- cut sprites from the untouched reference ---
def sprite(rect, kind, name):
    x0, y0, x1, y1 = rect
    f = orig[y0:y1, x0:x1].astype(int); r, g, b = f[..., 0], f[..., 1], f[..., 2]
    m = ((r > 150) & (g > 110) & (b < 140) & (r > b * 1.5)) if kind == "gold" else ((b > 140) & (b > r + 45))
    m = m.astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    keep = np.zeros_like(m)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] > 40: keep[lab == i] = 1
    keep = cv2.morphologyEx(keep, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    cnts, _ = cv2.findContours(keep, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    solid = np.zeros_like(keep); cv2.drawContours(solid, cnts, -1, 1, -1)
    alpha = cv2.GaussianBlur(solid.astype(np.float32), (0, 0), 0.8)
    ys, xs = np.where(solid > 0)
    out = np.dstack([f.astype(np.uint8), (alpha * 255).astype(np.uint8)])[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    Image.fromarray(out, "RGBA").save(f"public/assets/achievements/{name}.png", optimize=True)
    print(name, out.shape[1], "x", out.shape[0])

sprite((352, 450, 392, 490), "gold", "coin")      # card 1 reward coin
sprite((730, 450, 776, 492), "blue", "diamond")   # card 2 reward diamond

# --- paint out the changing text ---
fill_letters((598, 34, 884, 103))                  # title
for r in [(1150, 38, 1252, 70), (1392, 38, 1448, 70), (1578, 38, 1628, 70)]: fill_letters(r)  # balances
fill_letters((98, 848, 212, 896))                 # Back word
for ri, row in enumerate(ROWS):
    for (cx0, cx1) in COLS:
        fill_letters((cx0 + 68, row["plaque"][0], cx1 - 68, row["plaque"][1]))
        y0, y1 = row["body"]; split = row["bottom"] - 45
        lc, rc = (cx0 + 14, cx0 + 19), (cx1 - 19, cx1 - 14)   # the plain card colour just inside the frame
        fill_margins((cx0 + 14, y0, cx1 - 14, split), lc, rc)
        fill_margins((cx0 + 50, split, cx1 - 50, y1), lc, rc)
Image.fromarray(a.clip(0, 255).astype(np.uint8)).save("public/assets/desktop/achievements-bg.webp", quality=92, method=6)
print("achievements-bg.webp saved")
