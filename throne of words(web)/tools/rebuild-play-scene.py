"""Play screen art on the new clean castle background (assets/reference/castle-background.png).

Keeps from the approved play art only the real interface: top bar (avatars, scores, timer), the word bar with Submit, the
robot (cut from the same character art used on the result screen) and its gold disc. Everything else is the new scene, so the
old patched / blurred areas are gone. English and Persian variants are built the same way.
Run from the web project folder: python3 tools/rebuild-play-scene.py
"""
import cv2, numpy as np
from PIL import Image

W, H = 1672, 941
scene = np.array(Image.open("assets/reference/castle-background.png").convert("RGB").resize((W, H), Image.LANCZOS)).astype(np.float32)
bot = Image.open("public/assets/result/bot.webp").convert("RGBA").crop((380, 68, 835, 753))
BOT_S, BOT_X, BOT_Y = 0.95, 1198, 191
bot = bot.resize((round(bot.width * BOT_S), round(bot.height * BOT_S)), Image.LANCZOS)

def top_mask(a, rect):
    """Dark purple + gold pieces of a top-bar item inside rect (sky, clouds, castle are left behind)."""
    x0, y0, x1, y1 = rect
    f = a[y0:y1, x0:x1].astype(int); r, g, b = f[..., 0], f[..., 1], f[..., 2]
    lum = (.3 * r + .59 * g + .11 * b)
    sky = (b > 140) & (b - r > 55) & (g > 60)
    m = ((lum < 118) & ~sky) | ((r > 170) & (g > 110) & (b < 120) & (r > b * 1.8))
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((11, 11), np.uint8))
    cnts, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    solid = np.zeros_like(m)
    for c in cnts:
        if cv2.contourArea(c) > 3000: cv2.drawContours(solid, [c], -1, 1, -1)
    solid = cv2.dilate(solid, np.ones((5, 5), np.uint8))
    full = np.zeros((H, W), np.float32); full[y0:y1, x0:x1] = solid
    return full

def soft_rect(rect, rad, feather):
    x0, y0, x1, y1 = rect
    m = np.zeros((H, W), np.float32)
    cv2.rectangle(m, (x0 + rad, y0), (x1 - rad, y1), 1, -1); cv2.rectangle(m, (x0, y0 + rad), (x1, y1 - rad), 1, -1)
    for cx, cy in ((x0 + rad, y0 + rad), (x1 - rad, y0 + rad), (x0 + rad, y1 - rad), (x1 - rad, y1 - rad)): cv2.circle(m, (cx, cy), rad, 1, -1)
    return cv2.GaussianBlur(m, (0, 0), feather)

def build(src_path, out_path):
    old = np.array(Image.open(src_path).convert("RGB"))
    ui = np.zeros((H, W), np.float32)
    for rect in ((136, 4, 562, 178), (648, 2, 1012, 106), (1120, 4, 1542, 172)):
        ui = np.maximum(ui, top_mask(old, rect))
    ui = np.maximum(ui, soft_rect((416, 694, 1334, 816), 40, 2.0))   # word bar + Submit (floor around it matches the new floor)
    ui = cv2.GaussianBlur(ui, (0, 0), 1.2)
    out = scene * (1 - ui[..., None]) + old.astype(np.float32) * ui[..., None]
    # robot: the same character as the result screen, on the new scene
    rb = np.array(bot).astype(np.float32); ra = rb[..., 3:] / 255.0
    ys, xs = BOT_Y, BOT_X
    out[ys:ys + rb.shape[0], xs:xs + rb.shape[1]] = out[ys:ys + rb.shape[0], xs:xs + rb.shape[1]] * (1 - ra) + rb[..., :3] * ra
    # gold disc under the robot, cut from the approved art with a soft ellipse
    dm = np.zeros((H, W), np.float32); cv2.ellipse(dm, (1465, 822), (192, 44), 0, 0, 360, 1, -1); dm = cv2.GaussianBlur(dm, (0, 0), 3)
    disc = old.astype(np.float32)
    # draw the disc first, the robot's feet again on top
    base = scene * (1 - dm[..., None]) + disc * dm[..., None]
    out2 = out.copy()
    under = dm[..., None] > 0.02
    out2 = np.where(under, base, out)
    out2[ys:ys + rb.shape[0], xs:xs + rb.shape[1]] = out2[ys:ys + rb.shape[0], xs:xs + rb.shape[1]] * (1 - ra) + rb[..., :3] * ra
    # the sprite canvas cuts the cape at its right edge: bring the cape's last strip from the approved art
    cape = np.zeros((H, W), np.float32)
    lum = old.astype(np.float32) @ np.array([.3, .59, .11], np.float32)
    cape[560:812, 1606:1672] = (lum[560:812, 1606:1672] < 120)
    cape = cv2.GaussianBlur(cv2.dilate(cape, np.ones((3, 3), np.uint8)), (0, 0), 1.2)
    cape[:, :1606] = 0
    out2 = out2 * (1 - cape[..., None]) + old.astype(np.float32) * cape[..., None]
    Image.fromarray(np.clip(out2, 0, 255).astype(np.uint8)).save(out_path, quality=92, method=6)
    print(out_path)

build("assets/reference/play-ui-source-en.webp", "public/assets/desktop/play-bg-v3.webp")
build("assets/reference/play-ui-source-fa.webp", "public/assets/desktop/play-bg-v3-fa.webp")
