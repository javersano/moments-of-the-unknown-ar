"""The 10-second sample on the website's AR banner (public/media/site/ar-demo.mp4).

No. 108, "Being Present Is the Best Medicine" (July 24, 2023: Justin's father in the pool with
Jaxon), hangs on a gallery wall, seen by a hand-held phone. The viewer finds it, the film plays
over it, the Film slider is dragged to 25% so the painting shows through, and back to 100%.
The interface is the viewer's own (from ar-demo-ui.py); the film covers the painting the same
way the viewer fits it. The hand motion repeats exactly every 10 s, so the loop is seamless.

  # the painting as on justinaversano.com (repo javersano/motu-images, site No. 253):
  #   paintings/1200/253.webp  ->  tmp/ar-demo/painting.webp
  python3 pipeline/site/ar-demo-ui.py && python3 pipeline/site/ar-demo.py
  ffmpeg -framerate 24 -i tmp/ar-demo/frames/%04d.png -c:v libx264 -preset veryfast -crf 25 \
    -pix_fmt yuv420p -movflags +faststart -an public/media/site/ar-demo.mp4
Then set DEMO_V in public/site/banners.js to the first 10 characters of the new file's sha256.
"""
import os
os.makedirs('tmp/ar-demo', exist_ok=True); os.chdir('tmp/ar-demo')
PAINTING = 'painting.webp'
FILM = '../../public/media/108.mp4'
import cv2, numpy as np, math, subprocess, os
W,H,FPS,SECS=480,640,24,10.0
N=int(FPS*SECS)
# ---- flat scene: gallery wall with the painting, a little larger than the frame for hand motion
SW,SH=600,780
rng=np.random.default_rng(3)
yy,xx=np.mgrid[0:SH,0:SW].astype(np.float32)
light=1.0-0.10*((xx-SW*0.62)**2+(yy-SH*0.30)**2)/(SW**2)           # a lamp up and to the right
low=cv2.resize(rng.normal(0,1,(SH//24,SW//24)).astype(np.float32),(SW,SH),interpolation=cv2.INTER_CUBIC)
fine=cv2.GaussianBlur(rng.normal(0,1,(SH,SW)).astype(np.float32),(0,0),0.8)
base=np.array([214,222,228],np.float32)                              # warm off-white plaster (BGR)
wall=base[None,None,:]*light[...,None]+ (2.2*low+2.0*fine)[...,None]
pw,ph=390,293; px=(SW-pw)//2; py=150
# soft shadow under the canvas
sh=np.zeros((SH,SW),np.float32); cv2.rectangle(sh,(px+4,py+10),(px+pw+4,py+ph+12),1.0,-1)
sh=cv2.GaussianBlur(sh,(0,0),9); wall*= (1-0.28*sh)[...,None]
wall=np.clip(wall,0,255).astype(np.uint8)
paint=cv2.resize(cv2.imread(PAINTING),(pw,ph),interpolation=cv2.INTER_AREA)
# ---- film frames
cap=cv2.VideoCapture(FILM); film=[]
while True:
    ok,f=cap.read()
    if not ok: break
    film.append(cv2.resize(f,(pw,ph),interpolation=cv2.INTER_AREA))
print('film frames',len(film))
# ---- UI overlays (rendered from the real app)
def rgba(p):
    im=cv2.imread(p,cv2.IMREAD_UNCHANGED); return im[...,:3].astype(np.float32), im[...,3:4].astype(np.float32)/255
search=rgba('ui/search.png'); cards={}
def card(v):
    v=int(round(v))
    if v not in cards: cards[v]=rgba(f'ui/card-{v:03d}.png')
    return cards[v]
# ---- timeline
def ease(x): x=min(1,max(0,x)); return x*x*(3-2*x)
def slider(t):
    if t<5.4: return 100
    if t<6.4: return 100-75*ease((t-5.4)/1.0)
    if t<7.8: return 25
    if t<8.6: return 25+75*ease((t-7.8)/0.8)
    return 100
LOCK, LOST = 1.6, 9.6
FILM_FROM = 1.5   # seconds into the film at the lock: its closest match to the painting comes while the slider is down
def fade(t):
    if t<LOCK: return 0.0
    if t<LOST: return ease((t-LOCK)/0.45)
    return 1-ease((t-LOST)/0.25)
def finger(t):  # touch on the slider thumb while dragging
    for a,b in ((5.2,6.55),(7.6,8.75)):
        if a<=t<=b: return min(1,(t-a)/0.18,(b-t)/0.18)
    return 0.0
TAU=2*math.pi/SECS
out=[]
os.makedirs('frames',exist_ok=True)
for i in range(N):
    t=i/FPS
    v=slider(t); a=fade(t)*v/100
    sc=wall.copy()
    reg=paint.astype(np.float32)
    if a>0:
        fi=int((t-LOCK+FILM_FROM)*FPS)%len(film)
        reg=reg*(1-a)+film[fi].astype(np.float32)*a
    sc[py:py+ph,px:px+pw]=reg.astype(np.uint8)
    # hand-held camera, looping exactly every 10 s
    dx=5*math.sin(TAU*t)+1.6*math.sin(3*TAU*t+0.7); dy=3.5*math.sin(2*TAU*t+1.1)+1.2*math.sin(5*TAU*t)
    rot=0.7*math.sin(TAU*t+0.4); s=1.0+0.012*math.sin(TAU*t+2.0)
    cx,cy=px+pw/2, py+ph/2
    M=cv2.getRotationMatrix2D((cx,cy),rot,s)
    M[0,2]+= W/2-cx+dx; M[1,2]+= 212-cy+dy                          # painting sits above the card
    fr=cv2.warpAffine(sc,M,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    fr=fr.astype(np.float32)
    fr+=rng.normal(0,2.2,(H,W,1)).astype(np.float32)                 # sensor grain
    ui=search if (t<LOCK or t>=LOST) else card(v)
    fr=fr*(1-ui[1])+ui[0]*ui[1]
    f=finger(t)
    if f>0:
        tx,ty=80+3.35*v, 534
        ov=fr.copy(); cv2.circle(ov,(int(tx),int(ty+4)),19,(40,40,40),-1,cv2.LINE_AA)
        fr=fr*(1-0.18*f)+ov*0.18*f
        ov=fr.copy(); cv2.circle(ov,(int(tx),int(ty)),17,(250,250,250),-1,cv2.LINE_AA)
        fr=fr*(1-0.45*f)+ov*0.45*f
    cv2.imwrite(f'frames/{i:04d}.png',np.clip(fr,0,255).astype(np.uint8))
print('frames done')
