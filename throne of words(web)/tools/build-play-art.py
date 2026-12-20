"""Play (Offline) art from the approved reference assets/reference/play-new-reference.png.

Removes what the game draws live: the 3 + 3 stars, the baked lion and letter "A" with their pedestals (emblems are live),
and the baked king on the left (the player's chosen avatar is drawn there). The robot, banners, bars and the gold discs stay.
Writes public/assets/desktop/play-bg-v3.webp ; then run  ONLY=play python3 tools/clean-art.py  for the Persian variant.
Run from the web project folder: python3 tools/build-play-art.py
"""
import cv2, numpy as np
from PIL import Image

REF = "assets/reference/play-new-reference.png"
OUT = "public/assets/desktop/play-bg-v3.webp"
img = cv2.cvtColor(np.array(Image.open(REF).convert("RGB")), cv2.COLOR_RGB2BGR)
H, W = img.shape[:2]

def fill(img, mask, scale=0.5, radius=7):
    """Smooth fill of the masked area (TELEA on a reduced copy), returned at full size."""
    sm = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    mm = (cv2.resize(mask, None, fx=scale, fy=scale, interpolation=cv2.INTER_NEAREST) > 0).astype(np.uint8) * 255
    out = cv2.inpaint(sm, mm, radius, cv2.INPAINT_TELEA)
    return cv2.resize(out, (img.shape[1], img.shape[0]), interpolation=cv2.INTER_CUBIC)

def wash(img, mask, sigma=14):
    """Fill the masked area row by row from its left/right surroundings (horizontal bands: sky, hills, floor), no streak fans."""
    known = (mask == 0).astype(np.float32)[..., None]
    f = img.astype(np.float32); out = f.copy(); have = known.copy()
    for sx in (sigma * 3, sigma * 8, sigma * 20, sigma * 50):
        num = cv2.GaussianBlur(f * known, (0, 0), sigmaX=sx, sigmaY=3); den = cv2.GaussianBlur(known[..., 0], (0, 0), sigmaX=sx, sigmaY=3)[..., None]
        take = (have < 0.5) & (den > 0.03)
        out = np.where(take, num / np.maximum(den, 1e-4), out); have = np.maximum(have, take.astype(np.float32))
    # soften the band edges a little vertically
    soft = cv2.GaussianBlur(out, (0, 0), sigmaX=2, sigmaY=5)
    return np.where(mask[..., None] > 0, soft, out).astype(np.uint8)

def apply(img, mask, filled, feather=3, grain=2.5):
    f = cv2.GaussianBlur(mask.astype(np.float32) / 255, (0, 0), feather)[..., None]
    g = np.random.default_rng(1).normal(0, grain, img.shape[:2])[..., None]
    return np.clip(img.astype(np.float32) * (1 - f) + (filled.astype(np.float32) + g) * f, 0, 255).astype(np.uint8)

# 1) stars under the two score boxes (gold stars and their dark ones) -> sky
star = np.zeros((H, W), np.uint8)
for x0, y0, x1, y1 in ((326, 143, 490, 192), (1196, 143, 1360, 192)):
    sub = img[y0:y1, x0:x1].astype(int); b, g, r = sub[..., 0], sub[..., 1], sub[..., 2]
    goldstar = (r > 170) & (g > 100) & (b < 130) & (r > b * 1.7)
    darkstar = ((r + g + b) < 330) & ~((b > r + 50) & (b > 100))
    m = (goldstar | darkstar).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    star[y0:y1, x0:x1] = m * 255
star = cv2.dilate(star, np.ones((11, 11), np.uint8))
# the stars hang under the boxes: replace them with the sky just below (mirrored), never with the box colours
mirror = img.copy()
for x0, y0, x1, y1 in ((326, 143, 490, 192), (1196, 143, 1360, 192)):
    h = y1 - y0
    row = img[y1 + 2:y1 + 8, x0 - 20:x1 + 20].astype(np.float32).mean(0, keepdims=True)   # the sky right below, smoothed sideways
    row = cv2.GaussianBlur(row, (0, 0), sigmaX=10, sigmaY=0.1)[:, 20:-20]
    mirror[y0:y1, x0:x1] = np.repeat(row, h, axis=0).astype(np.uint8)
img = apply(img, star, mirror, 1.5, 0)

# 2) lion, "A" and both pedestals: the wall, stairs and terrace behind them come from the clean castle picture
#    (assets/reference/castle-background.png), placed so its great door and stairs sit where the hall's door is.
c = np.zeros((H, W), np.uint8)
ell = lambda ct, a: cv2.ellipse(c, ct, a, 0, 0, 360, 255, -1)
ell((690, 460), (172, 182)); ell((692, 598), (172, 52)); ell((996, 598), (156, 52)); ell((1000, 470), (170, 190))
cv2.fillPoly(c, [np.array([(872, 562), (1000, 332), (1124, 562)])], 255)
c = cv2.dilate(c, np.ones((19, 19), np.uint8))
bg = cv2.cvtColor(np.array(Image.open("assets/reference/castle-background.png").convert("RGB").resize((W, H), Image.LANCZOS)), cv2.COLOR_RGB2BGR)
sc = 0.84
M = np.float32([[sc, 0, 836 - sc * 836], [0, sc, 335 - sc * 425]])
warp = cv2.warpAffine(bg, M, (W, H), flags=cv2.INTER_AREA)
ring = (cv2.dilate(c, np.ones((41, 41), np.uint8)) - c) > 0
gain = (img[ring].reshape(-1, 3).mean(0) + 1) / (warp[ring].reshape(-1, 3).mean(0) + 1)
filled = np.clip(warp.astype(np.float32) * gain, 0, 255)
img = apply(img, c, filled, 7, 0)

# 3) the baked king: his silhouette only (banner, pillar and the gold disc under him stay)
king = np.zeros((H, W), np.uint8)
cv2.fillPoly(king, [np.array([(212, 188), (290, 186), (300, 262), (388, 300), (384, 420), (405, 560), (425, 700), (418, 790), (300, 805),
                              (200, 805), (40, 805), (0, 800), (0, 745), (40, 690), (80, 560), (115, 440), (140, 330), (150, 285), (205, 262)])], 255)
king = cv2.dilate(king, np.ones((15, 15), np.uint8))
img = apply(img, king, wash(img, king, 10), 4)

Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB)).save(OUT, quality=92, method=6)
print(OUT)
