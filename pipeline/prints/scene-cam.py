#!/usr/bin/env python3
"""Fake phone camera for testing a print: the flattened print on a plain table, seen from above.

  python3 pipeline/prints/scene-cam.py <print.png> <out.y4m> [--fill 0.87] [--secs 30]

--fill is the share of the camera's width the print takes: 0.87 is close up, 0.70 shows the whole
sheet with table around it (the overhead preview). Hand shake is small, as from a steady hand.

Use this, not a replay of the phone photo itself: a photo already holds its own perspective, and a
camera filming it adds another that no real view has, so tracking fails in a way it doesn't on a phone.
"""
import argparse, math
import cv2
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('print'); ap.add_argument('out')
ap.add_argument('--fill', type=float, default=0.87)
ap.add_argument('--secs', type=float, default=30)
a = ap.parse_args()

pr = cv2.imread(a.print)
ph, pw = pr.shape[:2]
W, H, FPS = 480, 640, 15
cw = int(round(pw / a.fill)); ch = int(round(cw * H / W))
ch = max(ch, int(ph * 1.08))
rng = np.random.default_rng(5)
n = cv2.GaussianBlur(rng.normal(0, 1, (ch // 4, cw // 4)).astype(np.float32), (0, 0), sigmaX=1.0, sigmaY=6.0)
n = cv2.resize(n, (cw, ch)); n = (n - n.min()) / (n.max() - n.min())
scene = np.dstack([28 + 38 * n, 42 + 44 * n, 66 + 58 * n]).astype(np.uint8)   # dark wood-ish table
y0, x0 = (ch - ph) // 2, (cw - pw) // 2
scene[y0:y0 + ph, x0:x0 + pw] = pr
sh, sw = scene.shape[:2]
with open(a.out, 'wb') as f:
    f.write(f'YUV4MPEG2 W{W} H{H} F{FPS}:1 Ip A1:1 C420jpeg\n'.encode())
    for i in range(int(FPS * a.secs)):
        t = i / FPS
        s = W / sw
        rot = math.radians(0.4 * math.sin(t * 0.7))
        tx = 1.5 * math.sin(t * 1.1) + 0.8 * math.sin(t * 2.3)
        ty = 1.5 * math.cos(t * 0.9) + 0.8 * math.sin(t * 1.7)
        c, sn = math.cos(rot) * s, math.sin(rot) * s
        M = np.array([[c, -sn, W / 2 - (c * sw / 2 - sn * sh / 2) + tx], [sn, c, H / 2 - (sn * sw / 2 + c * sh / 2) + ty]], np.float32)
        fr = cv2.warpAffine(scene, M, (W, H), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE)
        fr = np.clip(fr.astype(np.float32) + rng.normal(0, 2.0, fr.shape), 0, 255).astype(np.uint8)
        f.write(b'FRAME\n'); f.write(cv2.cvtColor(fr, cv2.COLOR_BGR2YUV_I420).tobytes())
print(a.out, int(FPS * a.secs), 'frames, print fills', f'{100 * pw * W / sw / W:.0f}% of the width')
