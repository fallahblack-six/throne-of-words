"""Exemplar-based fill (Criminisi style): the hole is rebuilt block by block from real patches of the nearby picture,
so it stays sharp and continues the walls, hills and floor around it instead of becoming a blur."""
import cv2, numpy as np

def quilt_fill(img, hole, block=28, search=230, seed=3, sources_exclude=None):
    rng = np.random.default_rng(seed)
    H, W = hole.shape
    out = img.astype(np.float32).copy()
    unknown = (hole > 0).astype(np.uint8)
    bad = unknown.copy() if sources_exclude is None else ((unknown > 0) | (sources_exclude > 0)).astype(np.uint8)
    half = block // 2
    guard = 0
    while unknown.sum() > 0 and guard < 4000:
        guard += 1
        # pick the block (centre on the hole border) with the most known pixels but still some unknown
        k = cv2.boxFilter(unknown.astype(np.float32), -1, (block, block), normalize=True, borderType=cv2.BORDER_CONSTANT)
        edge = cv2.dilate((1 - unknown).astype(np.uint8), np.ones((5, 5), np.uint8)) * unknown
        score = np.where((edge > 0) & (k > 0.02), 1 - k, -1)
        cy, cx = np.unravel_index(np.argmax(score), score.shape)
        if score[cy, cx] < 0: break
        y0, x0 = max(0, cy - half), max(0, cx - half); y1, x1 = min(H, y0 + block), min(W, x0 + block); y0, x0 = y1 - block, x1 - block
        tpl = out[y0:y1, x0:x1]; tm = (1 - unknown[y0:y1, x0:x1]).astype(np.float32)
        sy0, sy1 = max(0, cy - search), min(H, cy + search); sx0, sx1 = max(0, cx - search), min(W, cx + search)
        win = out[sy0:sy1, sx0:sx1]
        res = cv2.matchTemplate(win, tpl, cv2.TM_SQDIFF, mask=np.dstack([tm] * 3))
        # candidates must be fully known/clean
        badwin = cv2.boxFilter(bad[sy0:sy1, sx0:sx1].astype(np.float32), -1, (block, block), normalize=False, borderType=cv2.BORDER_CONSTANT)
        bw = badwin[half:half + res.shape[0], half:half + res.shape[1]] if badwin.shape[0] >= res.shape[0] + half else None
        # box filter is centred, matchTemplate result index (i,j) = patch top-left -> centre (i+half, j+half)
        okm = np.zeros(res.shape, bool)
        ii, jj = np.mgrid[0:res.shape[0], 0:res.shape[1]]
        cyy = np.clip(ii + half, 0, badwin.shape[0] - 1); cxx = np.clip(jj + half, 0, badwin.shape[1] - 1)
        okm = badwin[cyy, cxx] < 0.5
        res = np.where(okm & np.isfinite(res), res, np.inf)
        if not np.isfinite(res).any(): unknown[y0:y1, x0:x1] = 0; continue
        flat = np.argsort(res, axis=None)[:6]
        pick = flat[rng.integers(0, len(flat))]
        py, px = np.unravel_index(pick, res.shape)
        src = win[py:py + block, px:px + block]
        # blend: known pixels of the block are kept, unknown ones come from the patch (soft seam)
        m = unknown[y0:y1, x0:x1].astype(np.float32)
        m = cv2.GaussianBlur(m, (0, 0), 2.0)[..., None] * (m[..., None] > 0) + (m[..., None] > 0) * 0
        m = np.maximum(m, (unknown[y0:y1, x0:x1][..., None] > 0).astype(np.float32) * 0.999)
        out[y0:y1, x0:x1] = out[y0:y1, x0:x1] * (1 - m) + src * m
        unknown[y0:y1, x0:x1] = 0
    return np.clip(out, 0, 255).astype(np.uint8)
