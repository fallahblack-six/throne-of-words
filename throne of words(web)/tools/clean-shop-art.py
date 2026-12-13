"""Erases live values and (for Persian) the painted English from the approved shop art. Run from the app folder."""
import numpy as np
from PIL import Image

src = np.array(Image.open("assets/reference/shop-reference.png").convert("RGB")).astype(float)

def erase(img, x0, y0, x1, y1, feather=6):
    # every row is rebuilt from the clean plate colour just left and right of the letters
    left = np.median(img[y0:y1, x0 - 5:x0], axis=1)[:, None, :]
    right = np.median(img[y0:y1, x1:x1 + 5], axis=1)[:, None, :]
    w = np.linspace(0, 1, x1 - x0)[None, :, None]
    fill = left * (1 - w) + right * w
    y = np.arange(y1 - y0); x = np.arange(x1 - x0)
    a = np.minimum.outer(np.minimum(y + 1, y[::-1] + 1), np.minimum(x + 1, x[::-1] + 1))
    a = np.clip(a / feather, 0, 1)[..., None]
    img[y0:y1, x0:x1] = img[y0:y1, x0:x1] * (1 - a) + fill * a

LIVE = [(172, 42, 322, 88), (1167, 28, 1243, 66), (1375, 28, 1436, 66), (1552, 28, 1603, 66)]
TEXT = [(714, 84, 986, 178), (545, 443, 665, 487), (866, 443, 1058, 487), (1265, 445, 1412, 488),
        (625, 733, 785, 778), (1110, 733, 1362, 783), (590, 857, 1086, 898)]
for name, rects in (("shop-bg-en", LIVE), ("shop-bg-fa", LIVE + TEXT)):
    img = src.copy()
    for r in rects:
        erase(img, *r)
    Image.fromarray(img.round().astype("uint8")).save(f"public/assets/desktop/{name}.webp", quality=92, method=6)

# Coins page: amounts, prices and live values are erased in both languages; other English lettering only for Persian.
src = np.array(Image.open("assets/reference/coins-reference.png").convert("RGB")).astype(float)
COIN_LIVE = [(172, 42, 322, 88), (1180, 28, 1250, 64), (1384, 28, 1436, 64), (1553, 28, 1602, 64),
             (522, 270, 678, 310), (870, 270, 1028, 310), (1222, 270, 1394, 310),
             (512, 541, 688, 581), (865, 541, 1040, 581), (1236, 541, 1424, 581),
             (553, 447, 657, 496), (905, 447, 1010, 496), (1281, 447, 1385, 496),
             (548, 730, 662, 779), (900, 730, 1017, 779), (1275, 730, 1392, 779)]
COIN_TEXT = [(803, 98, 1034, 178), (595, 857, 1082, 898), (126, 856, 210, 898), (1435, 262, 1534, 331)]
for name, rects in (("coins-bg-en", COIN_LIVE), ("coins-bg-fa", COIN_LIVE + COIN_TEXT)):
    img = src.copy()
    for r in rects:
        erase(img, *r)
    Image.fromarray(img.round().astype("uint8")).save(f"public/assets/desktop/{name}.webp", quality=92, method=6)
