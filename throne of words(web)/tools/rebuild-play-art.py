"""Clean background behind the Offline emblems (replaces the old blocky patch).

Takes the approved original play art (assets/reference/play-bg-original.webp), paints out only the silhouettes of the
baked lion, laurels, "A" and pedestals with a smooth fill, adds a soft glow, and writes ONLY that area into the current
play-bg-v3 and play-bg-v3-fa art (everything else of the current art stays untouched).
Both the English and the Persian art get the same fix (each file keeps all its other edits).
Run from the web project folder: python3 tools/rebuild-play-art.py
"""
import cv2, numpy as np
from PIL import Image

ORIG = "assets/reference/play-bg-original.webp"
TARGETS = ["public/assets/desktop/play-bg-v3.webp", "public/assets/desktop/play-bg-v3-fa.webp"]
orig = cv2.cvtColor(np.array(Image.open(ORIG).convert("RGB")), cv2.COLOR_RGB2BGR)
H, W = orig.shape[:2]

m = np.zeros((H, W), np.uint8)
ell = lambda c, a: cv2.ellipse(m, c, a, 0, 0, 360, 255, -1)
ell((690, 460), (172, 182)); ell((692, 598), (172, 52)); ell((996, 598), (156, 52))
cv2.fillPoly(m, [np.array([(872, 562), (1000, 332), (1124, 562)])], 255)
m = cv2.dilate(m, np.ones((19, 19), np.uint8))

x0, y0, x1, y1 = 420, 230, 1260, 720
sub, mk = orig[y0:y1, x0:x1], m[y0:y1, x0:x1]
s = 0.5
sm = cv2.resize(sub, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
mm = (cv2.resize(mk, None, fx=s, fy=s, interpolation=cv2.INTER_NEAREST) > 0).astype(np.uint8) * 255
filled = cv2.inpaint(sm, mm, 7, cv2.INPAINT_TELEA)
up = cv2.resize(filled, (sub.shape[1], sub.shape[0]), interpolation=cv2.INTER_CUBIC).astype(np.float32)

# soft warm glow behind each emblem, so the fill reads as the art's own magic light
yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
glow = np.zeros(up.shape[:2], np.float32)
for cx, cy, rx, ry, k in ((692, 500, 230, 230, .30), (996, 500, 210, 230, .30)):
    glow += k * np.clip(1 - np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2), 0, 1) ** 1.6
tint = np.array([235, 215, 255], np.float32)  # BGR: warm lavender-white
up = up + (255 - up) * glow[..., None] * (tint / 255.0) * 0.6
up += np.random.default_rng(1).normal(0, 2.5, up.shape[:2])[..., None]  # fine grain so it is not flat
up = np.clip(up, 0, 255)

f = cv2.GaussianBlur(mk.astype(np.float32) / 255, (0, 0), 3)[..., None]
for path in TARGETS:
    cur = cv2.cvtColor(np.array(Image.open(path).convert("RGB")), cv2.COLOR_RGB2BGR)
    out = cur.copy()
    out[y0:y1, x0:x1] = (cur[y0:y1, x0:x1] * (1 - f) + up * f).astype(np.uint8)
    Image.fromarray(cv2.cvtColor(out, cv2.COLOR_BGR2RGB)).save(path, quality=92, method=6)
    print(path, "rebuilt")
