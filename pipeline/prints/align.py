#!/usr/bin/env python3
"""Find the frame and crop of a film that a print was made from, and the viewer's fit for it.

  python3 pipeline/prints/align.py <print.png> <film.mp4> <out-dir>

print.png is the flattened sheet from rectify.py. The film is the clip the print should play
(the viewer's copy, e.g. public/media/125.mp4). Works with paint, crayon or spray on top of the
print: it matches only the visible printed ink (fine halftone texture, low colour), on the
print's darkest channel, so painted colours read as dark rather than as false highlights.

Writes to out-dir:
  fit.json    frame, crop, the viewer's "fit" (cover + zoom/dx/dy), match scores, and drift
  align.jpg   print | film cropped to the paper | both at 50%: LOOK AT IT
Drift says how far the face/scene moves away from the matched frame over the clip, as a share
of the print's height. The viewer always plays from 0 s, so drift at 0 s is what shows as the
film fades in.
"""
import json, os, sys
import cv2
import numpy as np

TW, TH_MAX = 300, 400          # working size of the print (long side 400)


def load_frames(path):
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 24
    out = []
    while True:
        ok, f = cap.read()
        if not ok: break
        out.append(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY))
    if not out: sys.exit(f'cannot read {path}')
    return out, fps


def print_template(img):
    """Darkest channel (paint -> dark, ink/paper tones kept) and a mask of visible printed ink."""
    h, w = img.shape[:2]
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
    k = max(h, w) / 1600
    hp = np.abs(gray - cv2.GaussianBlur(gray, (0, 0), 2.5 * k))
    tex = cv2.GaussianBlur(hp, (0, 0), 10 * k)
    sat = cv2.GaussianBlur(cv2.cvtColor(img, cv2.COLOR_BGR2HSV)[..., 1].astype(np.float32), (0, 0), 5 * k)
    mask = ((tex > 12) & (sat < 40)).astype(np.uint8) * 255
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((max(3, int(15 * k)), max(3, int(15 * k))), np.uint8))
    if (mask > 0).mean() < 0.08:                     # no halftone to speak of: use everything that isn't paint
        mask = (sat < 40).astype(np.uint8) * 255
    tpl = cv2.GaussianBlur(img.min(axis=2), (0, 0), 4 * k)
    return tpl, mask


def ecc(tpl, mask, frame, W, iters=60):
    try:
        cc, W2 = cv2.findTransformECCWithMask(tpl, frame, mask, np.full(frame.shape, 255, np.uint8), W.astype(np.float32),
                                              cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, iters, 1e-5), 5)
    except cv2.error:
        return -1.0, None
    h, w = tpl.shape; fh, fw = frame.shape
    q = np.array([[0, 0, 1], [w, 0, 1], [w, h, 1], [0, h, 1]], np.float32) @ W2.T
    if (q[:, 0].min() < -0.02 * fw or q[:, 1].min() < -0.02 * fh or q[:, 0].max() > 1.02 * fw or q[:, 1].max() > 1.02 * fh
            or abs(W2[0, 0]) < 1e-3 or abs(W2[1, 1] / W2[0, 0] - 1) > 0.15):      # off the frame, or not a plausible crop
        return -1.0, None
    return float(cc), W2


def main():
    if len(sys.argv) < 4: sys.exit(__doc__)
    pr_path, film, out = sys.argv[1:4]
    os.makedirs(out, exist_ok=True)
    img = cv2.imread(pr_path)
    ph, pw = img.shape[:2]; pa = pw / ph
    tw, th = (TW, int(round(TW / pa))) if pa < 1 else (TH_MAX, int(round(TH_MAX / pa)))
    tpl_full, mask_full = print_template(img)
    frames, fps = load_frames(film)
    H, Wd = frames[0].shape
    va = Wd / H
    T = cv2.resize(tpl_full, (tw, th), interpolation=cv2.INTER_AREA).astype(np.float32)
    M = cv2.resize(mask_full, (tw, th), interpolation=cv2.INTER_NEAREST)
    print(f'print {pw}x{ph} (aspect {pa:.3f}), film {Wd}x{H}, {len(frames)} frames at {fps:g} fps, ink mask {100 * (M > 0).mean():.0f}% of the print')

    # 1. coarse: many starting crops x every 12th frame, half resolution
    half = [cv2.GaussianBlur(cv2.resize(f, (Wd // 2, H // 2), interpolation=cv2.INTER_AREA), (0, 0), 1.0).astype(np.float32) for f in frames]
    maxh = min(1.0, va / pa)                                  # the crop can't be taller or wider than the frame
    seeds = []
    for hf in np.linspace(0.45, maxh, 6):
        ch = hf * H / 2; cw = ch * pa
        for cx in (0.3, 0.4, 0.5, 0.6, 0.7):
            for cy in (0.45, 0.5, 0.55):
                x0 = cx * Wd / 2 - cw / 2; y0 = cy * H / 2 - ch / 2
                if x0 < -0.05 * Wd / 2 or y0 < -0.05 * H / 2 or x0 + cw > 1.05 * Wd / 2 or y0 + ch > 1.05 * H / 2: continue
                seeds.append(np.array([[cw / tw, 0, x0], [0, ch / th, y0]], np.float32))
    coarse = []
    for fi in range(0, len(frames), 12):
        for S in seeds:
            cc, W2 = ecc(T, M, half[fi], S, iters=40)
            if W2 is not None: coarse.append((cc, fi, W2))
    coarse.sort(key=lambda r: -r[0])
    print(f'coarse: {len(coarse)} starts; best {coarse[0][0]:.3f} at frame {coarse[0][1]}')

    # 2. refine the best few at full resolution over nearby frames
    full = {}
    def F(i):
        if i not in full: full[i] = cv2.GaussianBlur(frames[i], (0, 0), 1.5).astype(np.float32)
        return full[i]
    best = (-1, None, None)
    tried = []
    for cc0, fi0, W0 in coarse[:6]:
        Wf = W0 * 2                                          # half -> full resolution (scale and position)
        if any(abs(fi0 - f) < 6 and np.abs(Wf - w).max() < 10 for f, w in tried): continue
        tried.append((fi0, Wf))
        for fi in range(max(0, fi0 - 12), min(len(frames), fi0 + 13), 2):
            cc, W2 = ecc(T, M, F(fi), Wf, iters=120)
            if cc > best[0]: best = (cc, fi, W2)
    ecc_best, fbest, Wb = best
    for fi in range(max(0, fbest - 2), min(len(frames), fbest + 3)):      # every frame around the best
        cc, W2 = ecc(T, M, F(fi), Wb, iters=200)
        if cc > ecc_best: ecc_best, fbest, Wb = cc, fi, W2

    # 3. the viewer can only crop (no rotation): best axis-aligned crop with the print's aspect, by masked NCC
    G = F(fbest); msk = M > 0
    t = T[msk]; t = (t - t.mean()) / t.std()
    def ncc(s, cx, cy):
        h = th * s; w = tw * s
        if cx - w / 2 < -1 or cy - h / 2 < -1 or cx + w / 2 > Wd + 1 or cy + h / 2 > H + 1:
            return -1.0                                      # the viewer can't show film that isn't there
        A = np.array([[w / tw, 0, cx - w / 2], [0, h / th, cy - h / 2]], np.float32)
        v = cv2.warpAffine(G, A, (tw, th), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)[msk]
        return float(((v - v.mean()) / (v.std() + 1e-6) * t).mean())
    s0 = float((Wb[0, 0] + Wb[1, 1]) / 2); c0 = Wb[:, :2] @ np.array([tw / 2, th / 2]) + Wb[:, 2]
    s0 = min(s0, H / th, Wd / tw)
    c0 = np.array([min(max(c0[0], tw * s0 / 2), Wd - tw * s0 / 2), min(max(c0[1], th * s0 / 2), H - th * s0 / 2)])
    bs = (ncc(s0, *c0), s0, c0[0], c0[1])
    for step_s, step_c, span in [(0.01, 4.0, 3), (0.003, 1.0, 3), (0.001, 0.5, 2)]:
        _, s, cx, cy = bs
        for ds in range(-span, span + 1):
            for dx in range(-span, span + 1):
                for dy in range(-span, span + 1):
                    v = ncc(s * (1 + ds * step_s), cx + dx * step_c, cy + dy * step_c)
                    if v > bs[0]: bs = (v, s * (1 + ds * step_s), cx + dx * step_c, cy + dy * step_c)
    score, s, cx, cy = bs
    h = th * s; w = tw * s; x0 = cx - w / 2; y0 = cy - h / 2

    # 4. the viewer's fit: fitTexture() in src/main.js ("cover", then zoom and offset)
    base_rx, base_ry = (pa / va, 1.0) if va > pa else (1.0, va / pa)
    rx, ry = w / Wd, h / H
    zoom = base_ry / ry
    dx = x0 / Wd - (1 - rx) / 2
    dy = (H - y0 - h) / H - (1 - ry) / 2
    fit = {'mode': 'cover', 'zoom': round(zoom, 4), 'dx': round(dx, 4), 'dy': round(dy, 4)}

    # 5. drift: how far the picture inside the crop moves over the clip, relative to the matched frame
    ix0, iy0 = int(max(0, x0)), int(max(0, y0)); ix1, iy1 = int(min(Wd, x0 + w)), int(min(H, y0 + h))
    ref = F(fbest)[iy0:iy1, ix0:ix1]
    drift = []
    for fi in sorted(set([0] + list(range(0, len(frames), max(1, int(fps)))) + [len(frames) - 1])):
        Wt = np.array([[1, 0, ix0], [0, 1, iy0]], np.float32)
        try:
            cc, Wt = cv2.findTransformECC(ref, F(fi), Wt, cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 100, 1e-6), None, 5)
            c = Wt[:, :2] @ np.array([(ix1 - ix0) / 2, (iy1 - iy0) / 2]) + Wt[:, 2] - np.array([(ix0 + ix1) / 2, (iy0 + iy1) / 2])
            drift.append((fi, round(100 * float(np.hypot(*c)) / h, 1), round(float(cc), 2)))
        except cv2.error:
            drift.append((fi, None, None))
    d0 = drift[0][1]
    dmax = max((d for _, d, _ in drift if d is not None), default=None)

    warnings = []
    if score < 0.35: warnings.append(f'weak match (ncc {score:.2f}): check align.jpg; the print may come from another film or a frame outside it')
    if x0 < -2 or y0 < -2 or x0 + w > Wd + 2 or y0 + h > H + 2: warnings.append('the print extends beyond the film frame: edges of the paper will show film borders')
    if d0 is not None and d0 > 5: warnings.append(f'the picture at 0 s is {d0}% of the print height away from the matched frame: the film will not line up as it fades in')

    res = {'print': os.path.basename(pr_path), 'film': os.path.basename(film), 'frame': fbest, 'time_s': round(fbest / fps, 2),
           'crop': [round(x0, 1), round(y0, 1), round(w, 1), round(h, 1)], 'fit': fit,
           'ncc': round(score, 3), 'ecc': round(ecc_best, 3),
           'drift_pct_of_height': {'at_0s': d0, 'max': dmax, 'by_frame': drift}, 'warnings': warnings}
    json.dump(res, open(os.path.join(out, 'fit.json'), 'w'), indent=1)

    # 6. picture to check by eye
    cap = cv2.VideoCapture(film); cap.set(cv2.CAP_PROP_POS_FRAMES, fbest); ok, fr = cap.read()
    A = np.array([[w / 600, 0, x0], [0, h / (600 / pa), y0]], np.float32)
    oh = int(round(600 / pa))
    crop = cv2.warpAffine(fr, A, (600, oh), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)
    pr = cv2.resize(img, (600, oh), interpolation=cv2.INTER_AREA)
    gap = np.full((oh, 20, 3), 245, np.uint8)
    cv2.imwrite(os.path.join(out, 'align.jpg'), np.hstack([pr, gap, crop, gap, cv2.addWeighted(pr, 0.5, crop, 0.5, 0)]), [cv2.IMWRITE_JPEG_QUALITY, 90])
    print(json.dumps({k: res[k] for k in ('frame', 'time_s', 'crop', 'fit', 'ncc', 'ecc')}))
    print('drift at 0 s: %s%%, max %s%% of the print height' % (d0, dmax))
    for wmsg in warnings: print('WARNING:', wmsg)


if __name__ == '__main__':
    main()
