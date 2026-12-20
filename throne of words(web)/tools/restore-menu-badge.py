"""Restores the Pair of Six badge (bottom-left of the main menu) that the rebuilt menu art had partly erased.
The complete badge is cut from the first approved menu art (menu-bg.webp) along its own black outline and
pasted into the current art (menu-bg-v2 and its -en / -fa variants).
Run from the web project folder: python3 tools/restore-menu-badge.py
"""
import cv2, numpy as np
from PIL import Image

D = "public/assets/desktop/"
box = (0, 740, 230, 941)                     # x0, y0, x1, y1 around the badge
orig = np.array(Image.open(D + "menu-bg.webp").convert("RGB"))
x0, y0, x1, y1 = box
crop = orig[y0:y1, x0:x1].astype(np.float32)
lum = crop @ np.array([.3, .59, .11], np.float32)
dark = (lum < 55).astype(np.uint8)
dark = cv2.morphologyEx(dark, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(dark, 8)
# the badge's outline is the biggest dark component that sits around the middle of the box
best = max(range(1, n), key=lambda i: st[i, cv2.CC_STAT_AREA])
comp = (lab == best).astype(np.uint8)
cnts, _ = cv2.findContours(comp, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
solid = np.zeros_like(comp); cv2.drawContours(solid, cnts, -1, 1, -1)
# only the badge itself: its round footprint, and nothing the outline touches outside it (the old cape, boots)
foot = np.zeros_like(solid); cv2.ellipse(foot, (110, 99), (95, 87), 0, 0, 360, 1, -1)
solid = cv2.morphologyEx(solid & foot, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
solid = cv2.dilate(solid, np.ones((3, 3), np.uint8))
alpha = cv2.GaussianBlur(solid.astype(np.float32), (0, 0), 0.9)[..., None]
np.save("/tmp/badge_alpha.npy", alpha)
Image.fromarray((alpha[..., 0] * 255).astype(np.uint8)).save("/tmp/badge_mask.png")
for name in ("menu-bg-v2", "menu-bg-v2-en", "menu-bg-v2-fa"):
    im = np.array(Image.open(D + name + ".webp").convert("RGB")).astype(np.float32)
    im[y0:y1, x0:x1] = im[y0:y1, x0:x1] * (1 - alpha) + crop * alpha
    Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).save(D + name + ".webp", quality=92, method=6)
    print(name)
