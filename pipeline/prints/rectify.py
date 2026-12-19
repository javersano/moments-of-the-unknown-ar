#!/usr/bin/env python3
"""Flatten a photo of a print (or any flat surface) into a straight-on image of the sheet.

  python3 pipeline/prints/rectify.py <photo> <out-dir> [--rough "x,y x,y x,y x,y"] [--aspect auto|0.75] [--width 1200]

Corners go TL, TR, BR, BL in photo pixels. Without --rough the sheet is found
automatically; when that fails (dark paper on a dark table, say), open
out-dir/find-corners.jpg, read the four corners off its grid and pass them with --rough.
Each edge is then fitted precisely to the paper's border, so rough corners within
about 3% of the photo are enough.

Writes to out-dir:
  print.png          the flattened sheet (this is what the app learns to recognise)
  corners.json       fitted corners, measured and chosen aspect
  check-corners.jpg  zooms of the four corners and four edge midpoints with the fitted outline: LOOK AT IT
"""
import argparse, json, math, os, sys
import cv2
import numpy as np

# Common sheet shapes (width/height, portrait). A measured aspect within 1.5% snaps to one.
PAPER = {'3:4 (18x24, 9x12)': 3 / 4, '2:3': 2 / 3, '4:5 (8x10, 16x20)': 4 / 5, '11x14': 11 / 14,
         'letter': 8.5 / 11, 'A-series': 1 / math.sqrt(2), '1:1': 1.0, '5:7': 5 / 7}


def find_rough(img):
    """Best-effort automatic quad: largest convex 4-gon among edge-closed regions."""
    h, w = img.shape[:2]
    k = max(1, int(round(max(h, w) / 800)))
    small = cv2.resize(img, (w // k, h // k), interpolation=cv2.INTER_AREA)
    g = cv2.GaussianBlur(cv2.cvtColor(small, cv2.COLOR_BGR2GRAY), (0, 0), 2)
    best = None
    for lo, hi in [(20, 60), (40, 120), (10, 40)]:
        e = cv2.dilate(cv2.Canny(g, lo, hi), np.ones((5, 5), np.uint8))
        cnts, _ = cv2.findContours(e, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
        for c in cnts:
            hull = cv2.convexHull(c)
            a = cv2.contourArea(hull)
            if a < 0.2 * small.shape[0] * small.shape[1] or a > 0.985 * small.shape[0] * small.shape[1]:
                continue
            ap = cv2.approxPolyDP(hull, 0.02 * cv2.arcLength(hull, True), True)
            if len(ap) != 4:
                continue
            p = ap.reshape(4, 2).astype(np.float64)
            ang = []
            for i in range(4):
                v1, v2 = p[i - 1] - p[i], p[(i + 1) % 4] - p[i]
                ang.append(math.degrees(math.acos(np.clip(v1 @ v2 / np.linalg.norm(v1) / np.linalg.norm(v2), -1, 1))))
            if max(abs(x - 90) for x in ang) > 25:
                continue
            if best is None or a > best[0]:
                best = (a, p * k)
    if best is None:
        return None
    return order(best[1])


def order(p):
    p = np.asarray(p, np.float64)
    s, d = p.sum(1), p[:, 0] - p[:, 1]
    return np.array([p[np.argmin(s)], p[np.argmax(d)], p[np.argmax(s)], p[np.argmin(d)]])


def refine(img, rough):
    """Fit each side to the paper's border near the rough outline.

    Every cross-section keeps its strongest few edges, not just one: wood grain and shadows
    run parallel to a sheet's border, but only the border stays one straight line along the
    whole side, so the line with support from the most cross-sections wins (RANSAC)."""
    f = img.astype(np.float32)
    b, g, r = cv2.split(f)
    feat = cv2.GaussianBlur(0.3 * r + 0.59 * g + 0.11 * b + 2.0 * (r - b), (0, 0), 1.5)  # brightness + warmth (paper vs wood)
    gx = cv2.Sobel(feat, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(feat, cv2.CV_32F, 0, 1, ksize=3)
    band = 0.03 * max(img.shape[:2])
    rng = np.random.default_rng(0)
    lines, stats = [], []
    for a, bb in [(0, 1), (1, 2), (3, 2), (0, 3)]:  # top, right, bottom, left
        p0, p1 = rough[a], rough[bb]
        L = np.linalg.norm(p1 - p0)
        d = (p1 - p0) / L
        n = np.array([-d[1], d[0]])
        offs = np.arange(-band, band + 0.5, 0.5).astype(np.float32)
        cand, prof = [], []
        for k, t in enumerate(np.arange(0.06 * L, 0.94 * L, max(2.0, L / 600))):
            c = p0 + d * t
            xs = (c[0] + n[0] * offs).reshape(1, -1).astype(np.float32)
            ys = (c[1] + n[1] * offs).reshape(1, -1).astype(np.float32)
            pr = np.abs(cv2.remap(gx, xs, ys, cv2.INTER_LINEAR)[0] * n[0] + cv2.remap(gy, xs, ys, cv2.INTER_LINEAR)[0] * n[1])
            peaks = [i for i in range(1, len(pr) - 1) if pr[i] > 40 and pr[i] >= pr[i - 1] and pr[i] >= pr[i + 1]]
            for i in sorted(peaks, key=lambda i: -pr[i])[:6]:
                cand.append((xs[0, i], ys[0, i])); prof.append(k)
        P = np.array(cand, np.float64); prof = np.array(prof)
        nprof = len(set(prof.tolist()))
        if nprof < 20:
            sys.exit('Too few edge points on one side. Pass better --rough corners.')
        best, bscore = None, -1
        for _ in range(1500):
            i, j = rng.choice(len(P), 2, replace=False)
            dd = P[j] - P[i]
            if np.linalg.norm(dd) < 0.2 * L or abs(dd @ d) / np.linalg.norm(dd) < 0.985:   # roughly along the side (within ~10 degrees)
                continue
            nn = np.array([-dd[1], dd[0]]) / np.linalg.norm(dd)
            inl = np.abs((P - P[i]) @ nn) < 1.5
            score = len(set(prof[inl].tolist()))          # cross-sections that support it, not points
            if score > bscore:
                best, bscore = inl, score
        Q = P[best]
        m = Q.mean(0)
        _, _, vt = np.linalg.svd(Q - m)
        dirv = vt[0] if vt[0] @ d > 0 else -vt[0]
        lines.append((m, dirv))
        res = (Q - m) @ np.array([-dirv[1], dirv[0]])
        stats.append((nprof, bscore, float(np.sqrt((res ** 2).mean()))))

    def meet(l1, l2):
        (m1, d1), (m2, d2) = l1, l2
        t = np.linalg.solve(np.array([d1, -d2]).T, m2 - m1)
        return m1 + t[0] * d1
    top, right, bottom, left = lines
    return np.array([meet(top, left), meet(top, right), meet(bottom, right), meet(bottom, left)]), stats


def measure_aspect(C, w, h, f_mm=26.0):
    """Sheet width/height from the homography, assuming a phone's main camera (~26 mm equivalent)."""
    f = math.hypot(w, h) * f_mm / 43.27
    K = np.array([[f, 0, w / 2], [0, f, h / 2], [0, 0, 1]])
    src = np.array([[0, 0], [1, 0], [1, 1], [0, 1]], np.float32)
    H = cv2.getPerspectiveTransform(src, C.astype(np.float32)).astype(np.float64)
    M = np.linalg.inv(K) @ H
    return float(np.linalg.norm(M[:, 0]) / np.linalg.norm(M[:, 1]))


def check_image(img, C, path):
    vis = img.copy()
    cv2.polylines(vis, [np.round(C * 4).astype(np.int32)], True, (0, 255, 0), 1, cv2.LINE_AA, shift=2)
    r = int(0.04 * max(img.shape[:2]))
    pts = list(C) + [(C[i] + C[(i + 1) % 4]) / 2 for i in range(4)]
    tiles = []
    for (x, y) in pts:
        x, y = int(x), int(y)
        t = vis[max(0, y - r):y + r, max(0, x - r):x + r]
        t = cv2.copyMakeBorder(t, 0, 2 * r - t.shape[0], 0, 2 * r - t.shape[1], cv2.BORDER_CONSTANT)
        tiles.append(cv2.resize(t, (300, 300), interpolation=cv2.INTER_NEAREST))
    cv2.imwrite(path, np.vstack([np.hstack(tiles[:4]), np.hstack(tiles[4:])]))


def grid_image(img, path):
    h, w = img.shape[:2]
    s = 1000 / max(h, w)
    v = cv2.resize(img, (int(w * s), int(h * s)), interpolation=cv2.INTER_AREA)
    step = 100 if max(h, w) > 1500 else 50
    for x in range(0, w, step):
        X = int(x * s); cv2.line(v, (X, 0), (X, v.shape[0]), (0, 255, 255) if x % (step * 5) == 0 else (0, 120, 120), 1)
        if x % (step * 5) == 0: cv2.putText(v, str(x), (X + 2, 14), 0, 0.4, (0, 255, 255), 1)
    for y in range(0, h, step):
        Y = int(y * s); cv2.line(v, (0, Y), (v.shape[1], Y), (0, 255, 255) if y % (step * 5) == 0 else (0, 120, 120), 1)
        if y % (step * 5) == 0: cv2.putText(v, str(y), (2, Y - 2), 0, 0.4, (0, 255, 255), 1)
    cv2.imwrite(path, v)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('photo'); ap.add_argument('out')
    ap.add_argument('--rough', help='"x,y x,y x,y x,y" TL TR BR BL in photo pixels')
    ap.add_argument('--aspect', default='auto', help='auto (measure, snap to a common sheet) or a number, width/height')
    ap.add_argument('--width', type=int, default=1200)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    img = cv2.imread(a.photo)
    if img is None: sys.exit(f'cannot read {a.photo}')
    h, w = img.shape[:2]
    grid_image(img, os.path.join(a.out, 'find-corners.jpg'))
    if a.rough:
        rough = order([[float(v) for v in p.split(',')] for p in a.rough.split()])
    else:
        rough = find_rough(img)
        if rough is None:
            sys.exit('Could not find the sheet automatically. Read the corners off find-corners.jpg and pass --rough.')
        print('auto rough corners', np.round(rough).astype(int).tolist())
    C, stats = refine(img, rough)
    meas = measure_aspect(C, w, h)
    if a.aspect == 'auto':
        name, val = min(PAPER.items(), key=lambda kv: abs(kv[1] - meas) / kv[1])
        aspect, chosen = (val, name) if abs(val - meas) / val < 0.015 else (meas, 'measured')
    else:
        aspect, chosen = float(a.aspect), 'given'
    W = a.width; H = int(round(W / aspect))
    M = cv2.getPerspectiveTransform(C.astype(np.float32), np.array([[0, 0], [W, 0], [W, H], [0, H]], np.float32))
    flat = cv2.warpPerspective(img, M, (W, H), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
    cv2.imwrite(os.path.join(a.out, 'print.png'), flat)
    check_image(img, C, os.path.join(a.out, 'check-corners.jpg'))
    info = {'photo': os.path.basename(a.photo), 'corners': np.round(C, 1).tolist(), 'aspect_measured': round(meas, 4),
            'aspect': round(aspect, 4), 'aspect_from': chosen, 'size': [W, H],
            'edges': [{'side': s, 'sections': n, 'support': k, 'rms_px': round(e, 2)} for s, (n, k, e) in zip(['top', 'right', 'bottom', 'left'], stats)]}
    json.dump(info, open(os.path.join(a.out, 'corners.json'), 'w'), indent=1)
    print(json.dumps(info))
    weak = [e for e in info['edges'] if e['support'] < 0.6 * e['sections'] or e['rms_px'] > 1.5]
    if weak: print('WARNING: weak edge fit on', [e['side'] for e in weak], '- check check-corners.jpg')


if __name__ == '__main__':
    main()
