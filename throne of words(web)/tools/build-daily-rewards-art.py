"""Daily Rewards art from the approved reference (assets/reference/daily-rewards-reference.png).

Output (public/assets/desktop/daily-rewards-bg.webp): the reference at the game's 1672x941, with the seven cards all
repainted as the plain locked card (no text, icon, tick, lock, button or glow), so every state is drawn live.
Sprites (public/assets/daily/*.png): coin stack, diamond, lock and tick cut from the same reference.
Run from the web project folder: python3 tools/build-daily-rewards-art.py
"""
import numpy as np, cv2
from PIL import Image

REF = "assets/reference/daily-rewards-reference.png"
W, H = 1672, 941
src = Image.open(REF).convert("RGB")
sx, sy = W / src.width, H / src.height
S = lambda r: (round(r[0] * sx), round(r[1] * sy), round(r[2] * sx), round(r[3] * sy))
base = src.resize((W, H), Image.LANCZOS)
orig = np.array(base).astype(np.uint8)
a = orig.copy().astype(float)

# card frames in reference px
CARDS = [(215, 307, 387, 700), (406, 307, 569, 700), (587, 307, 750, 700), (769, 307, 927, 700),
         (945, 307, 1104, 700), (1122, 307, 1284, 700), (1303, 307, 1469, 700)]
CARDS = [S(c) for c in CARDS]

# --- sprites (cut from the untouched reference) ---
def sprite(rect, kind, name, grow=2):
    x0, y0, x1, y1 = S(rect)
    f = orig[y0:y1, x0:x1].astype(int)
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    if kind == "gold": m = (r > 150) & (g > 115) & (b < 140) & (r > b * 1.6)
    elif kind == "blue": m = (b > 150) & (b > r + 55)
    else: m = (g > 165) & (g > r + 55) & (g > b + 70)
    m = m.astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    keep = np.zeros_like(m)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] > 40: keep[lab == i] = 1
    keep = cv2.morphologyEx(keep, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    cnts, _ = cv2.findContours(keep, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    solid = np.zeros_like(keep); cv2.drawContours(solid, cnts, -1, 1, -1)
    solid = cv2.dilate(solid, np.ones((2 * grow + 1, 2 * grow + 1), np.uint8))
    alpha = cv2.GaussianBlur(solid.astype(np.float32), (0, 0), 0.9)
    ys, xs = np.where(solid > 0)
    pad = 2
    y0c, y1c, x0c, x1c = max(0, ys.min() - pad), ys.max() + pad + 1, max(0, xs.min() - pad), xs.max() + pad + 1
    out = np.dstack([f.astype(np.uint8), (alpha * 255).astype(np.uint8)])[y0c:y1c, x0c:x1c]
    Image.fromarray(out, "RGBA").save(f"public/assets/daily/{name}.png", optimize=True)
    print(name, out.shape[1], "x", out.shape[0])

def sprite_bg(rect, name, lo=34, hi=110):
    """Alpha = how far each pixel is from the plain card colour beside it (keeps the soft glow, no holes)."""
    x0, y0, x1, y1 = S(rect)
    f = orig[y0:y1, x0:x1].astype(np.float32)
    bg = (np.median(f[:, :6], axis=1)[:, None] * 0.5 + np.median(f[:, -6:], axis=1)[:, None] * 0.5)
    dist = np.linalg.norm(f - bg, axis=-1)
    al = np.clip((dist - lo) / (hi - lo), 0, 1)
    # the soft glow fades out before the crop's edge, so no rectangle shows on the card
    hh, ww = al.shape
    yy, xx = np.mgrid[0:hh, 0:ww].astype(np.float32)
    rad = np.sqrt(((xx - ww / 2) / (ww / 2)) ** 2 + ((yy - hh / 2) / (hh / 2)) ** 2)
    al *= np.clip((1.0 - rad) / 0.35, 0, 1)
    al = cv2.GaussianBlur(al, (0, 0), 0.8)
    ys, xs = np.where(al > 0.04)
    y0c, y1c, x0c, x1c = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    out = np.dstack([f.astype(np.uint8), (al * 255).astype(np.uint8)])[y0c:y1c, x0c:x1c]
    Image.fromarray(out, "RGBA").save(f"public/assets/daily/{name}.png", optimize=True)
    print(name, out.shape[1], "x", out.shape[0])

sprite_bg((226, 386, 378, 500), "coins")
sprite_bg((424, 394, 554, 498), "diamond")
sprite_bg((994, 570, 1060, 644), "lock", 30, 90)
sprite((262, 570, 340, 636), "green", "check")

# --- blank card template: Day 6 with its content painted out ---
def blank_card(card):
    x0, y0, x1, y1 = card
    t = a[y0:y1, x0:x1].copy()
    h, w = t.shape[:2]
    # per-row colour from the card's own side margins (plain purple), soft left/right shading
    L = np.median(t[:, 12:22], axis=1); R = np.median(t[:, w - 22:w - 12], axis=1)
    k = 30
    sm = lambda v: np.array([np.pad(v, ((k, k), (0, 0)), mode="edge")[i:i + 2 * k + 1].mean(0) for i in range(len(v))])
    L, R = sm(L), sm(R)
    tt = np.linspace(0, 1, w)[None, :, None]
    fillc = L[:, None] * (1 - tt) + R[:, None] * tt
    # header pill (Day N letters): rows repainted from the pill's own side ends
    ya, yb = int(.03 * h), int(.152 * h)
    pl = np.median(t[ya:yb, 22:32], axis=1); pr = np.median(t[ya:yb, w - 32:w - 22], axis=1)
    hh = yb - ya
    pill = pl[:, None] * (1 - tt[:, :, :]) + pr[:, None] * tt
    t[ya:yb, 24:w - 24] = pill[:, 24:w - 24]
    # body: icon, amount, status
    ya, yb = int(.165 * h), int(.985 * h)
    t[ya:yb, 12:w - 12] = fillc[ya:yb, 12:w - 12]
    return t

tpl = blank_card(CARDS[5])
tpl_img = Image.fromarray(tpl.astype(np.uint8))

# --- clear the gaps' glow around Day 3 (sampled from the Day 4 / Day 5 gap), then paste the blank card on all seven ---
gx0, gx1 = CARDS[3][2] + 4, CARDS[4][0] - 4
d3 = CARDS[2]
for y in range(d3[1] - 24, d3[3] + 24):
    row = np.median(a[y, gx0:gx1], axis=0)
    a[y, d3[0] - 14:d3[2] + 14] = row
for c in CARDS:
    x0, y0, x1, y1 = c
    patch = np.array(tpl_img.resize((x1 - x0, y1 - y0), Image.LANCZOS)).astype(float)
    # feather the paste so the frame blends into the art around it
    m = np.zeros((y1 - y0, x1 - x0), np.float32); m[1:-1, 1:-1] = 1
    m = cv2.GaussianBlur(m, (0, 0), 0.7)[..., None]
    a[y0:y1, x0:x1] = a[y0:y1, x0:x1] * (1 - m) + patch * m

Image.fromarray(a.clip(0, 255).astype(np.uint8)).save("public/assets/desktop/daily-rewards-bg.webp", quality=92, method=6)
print("daily-rewards-bg.webp saved")
