"""Render the viewer's own interface (searching hint, and the card for No. 108 at every Film value
0-100%) as transparent 480x640 PNGs, for the website's AR sample video. Serve a build first:
  npx vite build && (cd dist && python3 -m http.server 8766) &
  python3 pipeline/site/ar-demo-ui.py   # writes tmp/ar-demo/ui/
"""
import os
os.makedirs('tmp/ar-demo/ui', exist_ok=True); os.chdir('tmp/ar-demo')
from playwright.sync_api import sync_playwright
W,H=480,640
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':W,'height':H},device_scale_factor=1)
    pg.goto('http://localhost:8766/'); pg.wait_for_timeout(2500)
    pg.add_style_tag(content='html,body{background:transparent!important} #stage{display:none!important} #intro{display:none!important}')
    pg.evaluate("""()=>{document.body.classList.add('running','searching');}""")
    pg.wait_for_timeout(300)
    pg.screenshot(path='ui/search.png',omit_background=True)
    pg.evaluate("""()=>{document.body.classList.remove('searching');
      document.getElementById('caption').textContent='No. 108  —  July 24, 2023';
      document.getElementById('title').textContent='Being Present Is the Best Medicine';}""")
    pg.wait_for_timeout(300)
    for v in range(0,101):
        pg.evaluate(f"""()=>{{const s=document.getElementById('opacity'); s.value={v}; document.getElementById('opacity-value').textContent='{v}%';}}""")
        pg.screenshot(path=f'ui/card-{v:03d}.png',omit_background=True)
    b.close()
