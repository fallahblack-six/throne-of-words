#!/usr/bin/env python3
"""Builds the art for the Language / Login / About / Share windows from the approved reference images.

Inputs : design/reference/window-<name>-reference.png (1536x1024, each window uses only its own image)
Outputs: web/public/assets/windows/<name>-bg.webp  (the same art, same size/aspect, with only the parts that
         become real HTML controls or translatable text, or that must not appear yet, painted over with the
         panel colours) and flag sprites cut from the Language reference.
No AI generation, no resizing, no cropping of the window art.
"""
import cv2, numpy as np
from PIL import Image, ImageDraw

REF, OUT = "design/reference/", "web/public/assets/windows/"

def load(n): return cv2.cvtColor(cv2.imread(REF + n), cv2.COLOR_BGR2RGB)
def save(a, n, q=90): Image.fromarray(a).save(OUT + n, "WEBP", quality=q, method=6)

def fill(img, core, outer, margin=10, smooth=10, rows=None):
    """Paint `core` with the colours just left/right of `outer` (row by row); the band between outer and core fades out."""
    ox0, oy0, ox1, oy1 = outer; cx0, cy0, cx1, cy1 = core
    out = img.astype(np.float32).copy()
    w = ox1 - ox0
    t = np.linspace(0, 1, w)[None, :, None]; t = t * t * (3 - 2 * t)
    for y in range(oy0, oy1):
        yc = y if rows is None else min(max(y, rows[0]), rows[1])  # sample rows kept inside a clean band
        ya, yb = max(0, yc - smooth), min(img.shape[0], yc + smooth + 1)
        L = np.median(img[ya:yb, ox0 - margin:ox0 - 2].reshape(-1, 3), axis=0)
        R = np.median(img[ya:yb, ox1 + 2:ox1 + margin].reshape(-1, 3), axis=0)
        out[y, ox0:ox1] = L[None] * (1 - t[0]) + R[None] * t[0]
    reg = cv2.GaussianBlur(out[oy0:oy1, ox0:ox1], (0, 0), 10)
    reg += np.random.default_rng(1).normal(0, 1.6, reg.shape)
    ys = np.arange(oy0, oy1)[:, None].astype(np.float32); xs = np.arange(ox0, ox1)[None, :].astype(np.float32)
    ramp = lambda v, o, c: np.ones_like(v) if c == o else np.clip((v - o) / (c - o), 0, 1)
    a = np.minimum(np.minimum(ramp(xs, ox0, cx0), ramp(-xs, -ox1, -cx1)), np.minimum(ramp(ys, oy0, cy0), ramp(-ys, -oy1, -cy1)))
    a = (a * a * (3 - 2 * a))[..., None]
    out[oy0:oy1, ox0:ox1] = reg * a + img[oy0:oy1, ox0:ox1].astype(np.float32) * (1 - a)
    return np.clip(out, 0, 255).astype(np.uint8)

def fill_v(img, core, outer, margin=8):
    """Like fill(), but interpolates column by column between the colours just above and below `outer`."""
    ox0, oy0, ox1, oy1 = outer; cx0, cy0, cx1, cy1 = core
    out = img.astype(np.float32).copy()
    top = np.median(img[oy0 - margin:oy0 - 2, ox0:ox1], axis=0).astype(np.float32)
    bot = np.median(img[oy1 + 2:oy1 + margin, ox0:ox1], axis=0).astype(np.float32)
    top = cv2.GaussianBlur(top[None], (0, 0), 10)[0]; bot = cv2.GaussianBlur(bot[None], (0, 0), 10)[0]
    t = np.linspace(0, 1, oy1 - oy0)[:, None, None]; t = t * t * (3 - 2 * t)
    reg = top[None] * (1 - t) + bot[None] * t
    reg += np.random.default_rng(2).normal(0, 1.6, reg.shape)
    ys = np.arange(oy0, oy1)[:, None].astype(np.float32); xs = np.arange(ox0, ox1)[None, :].astype(np.float32)
    ramp = lambda v, o, c: np.ones_like(v) if c == o else np.clip((v - o) / (c - o), 0, 1)
    a = np.minimum(np.minimum(ramp(xs, ox0, cx0), ramp(-xs, -ox1, -cx1)), np.minimum(ramp(ys, oy0, cy0), ramp(-ys, -oy1, -cy1)))
    a = (a * a * (3 - 2 * a))[..., None]
    out[oy0:oy1, ox0:ox1] = reg * a + img[oy0:oy1, ox0:ox1].astype(np.float32) * (1 - a)
    return np.clip(out, 0, 255).astype(np.uint8)

def erase(img, core, outer, mode="h", **k): return (fill_v if mode == "v" else fill)(img, core, outer, **k)
CLAMP = {"language": (392, 716)}

JOBS = {
  "language": [
    ((560,112,985,205), (544,100,1001,217)),            # title text
    ((525,250,1010,310), (505,244,1030,316)),           # "Choose Your Language"
    ((292,364,1250,746), (262,357,1282,754)),           # the 4 language buttons (rebuilt as real buttons)
    ((748,812,925,895), (732,800,943,908)),             # Back text
  ],
  "login": [
    ((600,100,950,212), (580,92,970,222)),              # title text
    ((525,245,1010,298), (505,238,1030,306)),           # subtitle
    ((515,358,790,412), (500,348,800,422)),             # email placeholder
    ((515,462,700,518), (500,452,712,528)),             # password placeholder
    ((1062,462,1138,520), (1048,452,1144,530)),         # eye icon (real toggle)
    ((680,562,868,632), (662,552,886,642)),             # Login button text
    ((388,654,1146,806), (360,648,1176,812)),           # "or", Google/Facebook (no backend)
    ((448,812,1090,870), (430,806,1100,876)),           # create-account line
    ((748,896,905,962), (734,888,918,970)),             # Back text
  ],
  "about": [
    ((625,110,915,205), (605,100,935,215)),             # title text
    ((775,335,1335,455), (760,325,1350,468)),           # description
    ((1010,535,1295,650), (1000,525,1310,660)),         # "Developed by: Pair of Six"
    ((200,676,1336,772), (184,666,1352,782), "v"),           # sample website / email / social pills
    ((680,785,870,820), (665,778,885,826)),             # sample version
    ((748,858,925,925), (732,848,943,935)),             # Back text
  ],
  "share": [
    ((615,108,930,208), (595,98,950,218)),              # title text
    ((805,262,1320,690), (790,252,1336,700)),           # heading, reward text, +100 coins
    ((200,700,1340,820), (186,694,1354,830), "v"),           # social buttons
    ((748,873,915,948), (734,866,930,956)),             # Back text
  ],
}

for name, jobs in JOBS.items():
    img = load(f"window-{name}-reference.png")
    for j in jobs:
        big = j[0][3] - j[0][1] > 300 and name in CLAMP
        img = erase(img, j[0], j[1], j[2] if len(j) > 2 else "h", **({"rows": CLAMP[name]} if big else {}))
    save(img, f"{name}-bg.webp")

# flag sprites (rounded) cut from the Language reference
lang = Image.open(REF + "window-language-reference.png").convert("RGB")
for n, box in {"en": (337,400,476,510), "fa": (835,401,973,509), "tr": (337,595,476,704), "ar": (835,596,973,704)}.items():
    s = lang.crop(box).convert("RGBA"); m = Image.new("L", s.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, s.size[0]-1, s.size[1]-1), radius=14, fill=255); s.putalpha(m)
    s.save(OUT + f"flag-{n}.webp", "WEBP", lossless=True, method=6)
print("ok")

# ---- Sound frame without its content (same art, same size): used as the shared frame of every settings window ----
sb = cv2.cvtColor(cv2.imread("web/public/assets/desktop/settings-bg.webp"), cv2.COLOR_BGR2RGB)
FRAME_JOBS = [
    ((434, 234, 1240, 722), (422, 226, 1252, 730), dict(rows=(250, 320), smooth=20, margin=8)),   # the 4 Sound rows + diamond divider
    ((516, 748, 772, 822), (506, 738, 782, 830), dict(rows=(762, 812), smooth=6)),   # Reset pill content
    ((910, 748, 1160, 822), (900, 738, 1170, 830), dict(rows=(762, 812), smooth=6)), # Save pill content
]
for core, outer, kw in FRAME_JOBS: sb = erase(sb, core, outer, **kw)
Image.fromarray(sb).save("web/public/assets/desktop/settings-frame.webp", "WEBP", quality=90, method=6)
Image.fromarray(sb[110:900, 380:1300]).save("/tmp/frame_crop.png")
