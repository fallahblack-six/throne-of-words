"""VIP background: the approved reference with every text/number erased (real text is drawn on top).
Usage: python3 tools/build-vip-art.py <reference.png>"""
import sys
import numpy as np
from PIL import Image
RECTS = [(1199,39,1293,71),(1413,39,1472,71),(1581,39,1637,71),(645,150,1024,194),
 (68,352,366,398),(474,352,752,398),(876,352,1120,398),(1262,349,1524,390),
 (48,422,388,494),(458,422,768,494),(838,428,1142,468),
 (132,516,308,568),(532,516,708,568),(916,516,1088,568),
 (204,599,312,648),(609,599,717,648),(1004,599,1112,648),
 (1284,420,1481,486),(1284,501,1481,569),(1286,586,1478,652),
 (1508,429,1610,470),(1508,512,1610,553),(1508,595,1610,637),
 (330,694,885,778),(1012,706,1222,764),(1438,708,1545,754),
 (108,800,416,855),(498,800,808,855),(894,800,1232,855),(1324,800,1640,855),(128,871,264,920)]
a = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(float)
# titles and notes: each row takes its own plate colour (the darker pixels of the row are never the lettering)
FLAT = {(1286,586,1478,652),(645,150,1024,194),(68,352,366,398),(474,352,752,398),(876,352,1120,398),(1262,349,1524,390),
 (108,800,416,855),(498,800,808,855),(894,800,1232,855),(1324,800,1640,855)}
for x0,y0,x1,y1 in RECTS:
    if (x0,y0,x1,y1) in FLAT:
        px = a[y0:y1, x0:x1].reshape(-1,3); a[y0:y1, x0:x1] = px[np.argsort(px.sum(axis=1))[int(len(px)*0.3)]]
    else:
        l = np.median(a[y0:y1, x0-4:x0], axis=1); r = np.median(a[y0:y1, x1:x1+4], axis=1)
        t = np.linspace(0,1,x1-x0)[None,:,None]
        a[y0:y1, x0:x1] = l[:,None,:]*(1-t) + r[:,None,:]*t
a[352:398, 876:1120] = a[360, 200]  # same plate colour as the first card
Image.fromarray(a.clip(0,255).astype(np.uint8)).save("public/assets/desktop/vip.webp", quality=92)
