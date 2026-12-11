import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
src = Image.open('/mnt/user-data/uploads/1000215105.png').convert('RGB')
W, H = src.size
def mask_btn(cx, cy, r, rib):
    m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=255)
    d.rounded_rectangle(rib, radius=(rib[3] - rib[1]) // 2, fill=255)
    return m
BTN = {  # circle centre, radius, ribbon
 'friends': (585, 830, 61, (517, 865, 651, 906)), 'daily': (760, 830, 61, (675, 865, 834, 906)),
 'news': (930, 830, 61, (863, 865, 996, 904)), 'comments': (1105, 830, 61, (1038, 865, 1178, 906))}
sprites = {}
for k, (cx, cy, r, rib) in BTN.items():
    m = mask_btn(cx, cy, r, rib).filter(ImageFilter.GaussianBlur(1))
    box = (min(cx - r, rib[0]) - 2, cy - r - 2, max(cx + r, rib[2]) + 2, rib[3] + 2)
    s = src.copy(); s.putalpha(m); sprites[k] = (s.crop(box), box)
# 1) rebuild the floor under the bottom row column by column (keeps the vertical light streaks of the marble)
a = np.array(src).astype(float)
X0, X1, Y0, Y1 = 505, 1192, 762, H
top = cv2.GaussianBlur(a[Y0 + 2:Y0 + 5, X0:X1].mean(0)[None].astype(np.float32), (0, 0), 3)[0]
bot = cv2.GaussianBlur(a[H - 6:H, X0:X1].mean(0)[None].astype(np.float32), (0, 0), 12)[0]
t = np.linspace(0, 1, Y1 - Y0)[:, None, None]
strip = top[None] * (1 - t) + bot[None] * t
rng = np.random.default_rng(1); strip += rng.normal(0, 3, strip.shape)
# soft blend at the left/right ends
w = np.ones(X1 - X0); e = 18; w[:e] = np.linspace(0, 1, e); w[-e:] = np.linspace(1, 0, e)
a[Y0:Y1, X0:X1] = a[Y0:Y1, X0:X1] * (1 - w[None, :, None]) + strip * w[None, :, None]
out = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
# 2) three buttons, evenly spaced around the same centre as before
for k, nx in (('friends', 670), ('news', 845), ('comments', 1020)):
    sp, box = sprites[k]; dx = nx - BTN[k][0]
    refl = sp.transpose(Image.FLIP_TOP_BOTTOM).filter(ImageFilter.GaussianBlur(2))
    al = np.array(refl.getchannel('A')).astype(float) * np.linspace(.18, 0, refl.height)[:, None]
    refl.putalpha(Image.fromarray(al.astype(np.uint8)))
    out.paste(refl, (box[0] + dx, box[3] - 2), refl)
    out.paste(sp, (box[0] + dx, box[1]), sp)
# 3) right Achievements -> Daily Challenge: calendar icon into the same gold circle, Daily Challenge ribbon on its ribbon
d_cx, d_cy = 760, 830
inner = src.crop((d_cx - 50, d_cy - 50, d_cx + 50, d_cy + 50)).resize((92, 92), Image.LANCZOS)
im = Image.new('L', (92, 92), 0); ImageDraw.Draw(im).ellipse((1, 1, 91, 91), fill=255); im = im.filter(ImageFilter.GaussianBlur(1))
out.paste(inner, (1592 - 46, 566 - 46), im)
rib_sp, rbox = sprites['daily'][0].crop((675 - sprites['daily'][1][0] - 0, 865 - sprites['daily'][1][1], 834 - sprites['daily'][1][0], 906 - sprites['daily'][1][1])), None
rib = rib_sp.resize((134, 35), Image.LANCZOS)
out.paste(rib, (1592 - 67, 590), rib)
out.save('/home/claude/menu-new.png')
