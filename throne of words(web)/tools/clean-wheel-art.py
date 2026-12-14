"""Wheel art: erases live values, cuts the approved icons and crown hub. Run from the app folder."""
import cv2, numpy as np
from PIL import Image

src = np.array(Image.open("assets/reference/wheel-reference-v4.png").convert("RGB"))

def erase(img, x0, y0, x1, y1, feather=6):
    left = np.median(img[y0:y1, x0 - 5:x0], axis=1)[:, None, :]
    right = np.median(img[y0:y1, x1:x1 + 5], axis=1)[:, None, :]
    w = np.linspace(0, 1, x1 - x0)[None, :, None]
    y = np.arange(y1 - y0); x = np.arange(x1 - x0)
    a = np.minimum.outer(np.minimum(y + 1, y[::-1] + 1), np.minimum(x + 1, x[::-1] + 1))
    a = np.clip(a / feather, 0, 1)[..., None]
    img[y0:y1, x0:x1] = img[y0:y1, x0:x1] * (1 - a) + (left * (1 - w) + right * w) * a

base = src.astype(float)
# the Free Spin plate is painted grey (used up): tint it purple, CSS greys it again when disabled
y0, y1, x0, x1 = 392, 520, 1215, 1622
m = Image.new("L", (x1 - x0, y1 - y0), 0)
from PIL import ImageDraw, ImageFilter
ImageDraw.Draw(m).rounded_rectangle((3, 3, x1 - x0 - 4, y1 - y0 - 4), 46, fill=255)
a = np.array(m.filter(ImageFilter.GaussianBlur(3)))[..., None] / 255
lum = base[y0:y1, x0:x1].mean(axis=2) / 255
tint = np.stack([np.interp(lum, [0, .45, .75, 1], c) for c in ([30, 135, 230, 255], [0, 15, 120, 250], [60, 200, 255, 255])], axis=2)
base[y0:y1, x0:x1] = base[y0:y1, x0:x1] * (1 - a) + tint * a

LIVE = [(155, 46, 305, 88), (1166, 34, 1240, 72), (1372, 36, 1432, 70), (1560, 36, 1604, 70),
        (1396, 466, 1545, 505), (1396, 608, 1545, 648), (1396, 759, 1545, 799)]
TEXT = [(1232, 232, 1600, 320), (1362, 408, 1578, 461), (1362, 550, 1578, 605), (108, 848, 198, 892)]
for name, rects in (("wheel-bg-v4-en", LIVE), ("wheel-bg-v4-fa", LIVE + TEXT)):
    img = base.copy()
    for r in rects:
        erase(img, *r)
    if name.endswith("fa"):
        # the two-line title sits on an irregular plate: cover the lettering with the plate's own purple
        m = Image.new("L", (src.shape[1], src.shape[0]), 0)
        d = ImageDraw.Draw(m)
        d.rounded_rectangle((734, 25, 944, 90), 18, fill=255)
        d.rounded_rectangle((682, 80, 1008, 142), 22, fill=255)
        a = np.array(m.filter(ImageFilter.GaussianBlur(2)))[..., None] / 255
        plate = np.stack([np.interp(np.arange(src.shape[0]), [25, 85, 142], c) for c in ([104, 62, 96], [14, 8, 12], [150, 104, 140])], axis=1)[:, None, :]
        img = img * (1 - a) + plate * a
    Image.fromarray(img.round().astype("uint8")).save(f"public/assets/desktop/{name}.webp", quality=92, method=6)

ICONS = {"diamonds": (780, 250, 890, 318), "coins": (936, 286, 1040, 358), "hourglass": (1008, 416, 1076, 504),
         "respin": (801, 610, 886, 676), "broom": (640, 273, 730, 358)}
for name, (x0, y0, x1, y1) in ICONS.items():
    crop = cv2.cvtColor(src[y0:y1, x0:x1], cv2.COLOR_RGB2BGR)
    mask = np.zeros(crop.shape[:2], np.uint8)
    cv2.grabCut(crop, mask, (3, 3, x1 - x0 - 6, y1 - y0 - 6), np.zeros((1, 65)), np.zeros((1, 65)), 8, cv2.GC_INIT_WITH_RECT)
    alpha = np.where((mask == 1) | (mask == 3), 255, 0).astype(np.uint8)
    Image.fromarray(np.dstack([src[y0:y1, x0:x1], alpha])).save(f"public/assets/desktop/wheel/{name}.webp", lossless=True)

cx, cy, r = 838, 475, 96
m = Image.new("L", (r * 8, r * 8), 0)
ImageDraw.Draw(m).ellipse((0, 0, r * 8 - 1, r * 8 - 1), fill=255)
Image.fromarray(np.dstack([src[cy - r:cy + r, cx - r:cx + r], np.array(m.resize((r * 2, r * 2), Image.LANCZOS))])).save("public/assets/desktop/wheel/hub.webp", quality=95)

# The diamond and broom are cut with traced outlines (their colours confuse the automatic cut).
OUTLINES = {"diamonds": [(806, 256), (868, 256), (887, 279), (836, 317), (784, 279)],
            "broom": [(714, 276), (729, 285), (712, 305), (718, 316), (708, 330), (686, 354), (668, 351), (648, 339), (662, 329), (676, 308), (692, 300), (700, 302)]}
for name, pts in OUTLINES.items():
    xs, ys = zip(*pts)
    x0, y0, x1, y1 = min(xs) - 2, min(ys) - 2, max(xs) + 2, max(ys) + 2
    m = Image.new("L", ((x1 - x0) * 4, (y1 - y0) * 4), 0)
    ImageDraw.Draw(m).polygon([((x - x0) * 4, (y - y0) * 4) for x, y in pts], fill=255)
    Image.fromarray(np.dstack([src[y0:y1, x0:x1], np.array(m.resize((x1 - x0, y1 - y0), Image.LANCZOS))])).save(f"public/assets/desktop/wheel/{name}.webp", lossless=True)
