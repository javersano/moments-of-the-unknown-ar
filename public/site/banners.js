/* MOTU banners for justinaversano.com/moments-of-the-unknown.
 *
 * Two printed-sign banners under the introduction to the paintings, in the look of the
 * show's signs (parchment, double rules, Playfair, the QR with the M seal in its centre):
 *   No. I   the Polaroid booth  -> genie.art/justin, with a flip-through of booth Polaroids
 *   No. II  the AR viewer       -> motu-ar.pages.dev, with a 10-second sample of the viewer at work
 *
 * Loaded by the page's header code injection:
 *   <script src="https://motu-ar.pages.dev/site/banners.js" defer></script>
 * Everything it uses sits next to it in /site/ (fonts, QR codes, Polaroids), so the
 * page needs nothing else. To show more Polaroids, add a 480px-wide webp to
 * /site/polaroids/ and its name to POLAROIDS below.
 */
(() => {
  const me = document.currentScript;
  const BASE = new URL('.', (me && me.src) || 'https://motu-ar.pages.dev/site/').href;
  const BOOTH = 'https://genie.art/justin';
  const AR = 'https://motu-ar.pages.dev';
  // Booth Polaroids, in the order they run: a few favourites first, then the rest by number.
  // Each page load opens the stack on a random one of them.
  const POLAROIDS = [
    '0034', '0032', '0077', '0004', '0066', '0051',
    '0001', '0003', '0038', '0048', '0049', '0055', '0065', '0070', '0072', '0075', '0102',
    '0125', '0130', '0132', '0134', '0135', 'motu',
  ];
  const FLIP_MS = 3600;
  const DEMO_V = 'e3a5e247d8';   // version of /media/site/ar-demo.mp4 (first 10 of its sha256)

  const css = `
@font-face{font-family:'MXB Playfair';font-style:normal;font-weight:400;font-display:swap;src:url(${BASE}fonts/playfair-display-latin-400-normal.woff2) format('woff2')}
@font-face{font-family:'MXB Playfair';font-style:italic;font-weight:400;font-display:swap;src:url(${BASE}fonts/playfair-display-latin-400-italic.woff2) format('woff2')}
@font-face{font-family:'MXB Playfair SC';font-style:normal;font-weight:400;font-display:swap;src:url(${BASE}fonts/playfair-display-sc-latin-400-normal.woff2) format('woff2')}
#mx .mx-ar{display:none!important}
#mx .mxb{container-type:inline-size;margin:38px 0 44px;clear:both}
#mx .mxb-in{display:grid;grid-template-columns:1fr;gap:24px}
@container (min-width:820px){#mx .mxb-in{grid-template-columns:1fr 1fr}}
#mx .mxb-card{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;
  padding:40px 34px 36px;color:#2b1c12;background:#f3ede3;
  background-image:radial-gradient(ellipse 120% 95% at 50% 46%,transparent 60%,rgba(150,118,84,.17) 100%);
  box-shadow:0 1px 2px rgba(43,28,18,.16),0 10px 28px -14px rgba(43,28,18,.45);
  font-family:'MXB Playfair',Georgia,serif;font-weight:400;letter-spacing:0;text-transform:none;line-height:1.2}
#mx .mxb-card::before{content:'';position:absolute;inset:12px;border:1.5px solid #2b1c12;pointer-events:none}
#mx .mxb-card::after{content:'';position:absolute;inset:17px;border:.75px solid #2b1c12;pointer-events:none}
#mx .mxb-card *{box-sizing:border-box}
#mx .mxb-card :where(p){margin:0;padding:0;font-family:inherit;font-size:inherit;line-height:inherit;letter-spacing:inherit;color:inherit;text-transform:none}
#mx .mxb-kicker{font-family:'MXB Playfair SC',Georgia,serif;font-size:13px;letter-spacing:.2em;color:#4a3826;line-height:1}
#mx .mxb-kicker span{color:#2b1c12}
#mx .mxb-title{margin:12px 0 0;font-family:'MXB Playfair SC',Georgia,serif;font-size:24px;line-height:1.12;letter-spacing:.035em;text-wrap:balance}
#mx .mxb-sub{margin-top:7px;font-style:italic;font-size:17px;line-height:1.3;color:#4a3826;text-wrap:balance}
#mx .mxb-rule{width:170px;height:5px;margin-top:18px;border-top:1.5px solid #2b1c12;border-bottom:.75px solid #2b1c12}
#mx .mxb-body{flex:1;display:flex;align-items:center;justify-content:center;gap:30px;margin-top:22px;flex-wrap:wrap}
#mx .mxb-scan{display:flex;flex-direction:column;align-items:center}
#mx .mxb-qr{display:block;width:156px;height:156px;line-height:0;border:0;background:none}
#mx .mxb-qr img{display:block;width:100%;height:100%;margin:0;border:0;box-shadow:none}
#mx .mxb-cap{margin-top:8px;font-family:'MXB Playfair SC',Georgia,serif;font-size:11.5px;letter-spacing:.18em;color:#4a3826}
#mx a.mxb-url{margin-top:4px;font-style:italic;font-size:17px;color:#2b1c12;text-decoration:none;
  border-bottom:1px solid rgba(43,28,18,.35);padding-bottom:1px;background:none}
#mx a.mxb-url:hover{border-bottom-color:#2b1c12}
#mx a.mxb-go{display:none;margin-top:22px;padding:11px 22px 10px;font-family:'MXB Playfair SC',Georgia,serif;font-size:15px;
  letter-spacing:.14em;color:#2b1c12;text-decoration:none;border:3px double #2b1c12;background:transparent}
#mx .mxb-stackwrap{--sw:156px;width:var(--sw);display:flex;flex-direction:column;align-items:center}
#mx .mxb-stack{position:relative;width:var(--sw);aspect-ratio:480/570;cursor:pointer;outline:none;touch-action:pan-y;
  -webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}
#mx .mxb-stack:focus-visible{outline:1px dashed #2b1c12;outline-offset:8px}
#mx .mxb-pol{position:absolute;inset:0;width:100%;height:100%;margin:0;border:0;display:block;background:#efe8dc;
  box-shadow:0 1px 1px rgba(43,28,18,.18),0 6px 14px -6px rgba(43,28,18,.5);pointer-events:none;-webkit-user-drag:none}
#mx .mxb-fly{display:none;transition:transform .55s cubic-bezier(.2,.7,.2,1),opacity .55s ease}
#mx .mxb-fly.out{transform:translate(70%,-6%) rotate(11deg)!important;opacity:0}
#mx input.mxb-range{-webkit-appearance:none;appearance:none;display:block;width:var(--sw);height:20px;margin:18px 0 0;padding:0;
  background:transparent;border:0;cursor:pointer;accent-color:#2b1c12}
#mx input.mxb-range:focus-visible{outline:1px dashed #2b1c12;outline-offset:4px}
#mx input.mxb-range::-webkit-slider-runnable-track{height:5px;box-sizing:border-box;background:transparent;
  border-top:1.5px solid #2b1c12;border-bottom:.75px solid #2b1c12}
#mx input.mxb-range::-webkit-slider-thumb{-webkit-appearance:none;width:13px;height:13px;margin-top:-5.5px;border-radius:50%;
  background:#2b1c12;border:2px solid #f3ede3;box-shadow:0 0 0 1px #2b1c12}
#mx input.mxb-range::-moz-range-track{height:5px;box-sizing:border-box;background:transparent;
  border-top:1.5px solid #2b1c12;border-bottom:.75px solid #2b1c12}
#mx input.mxb-range::-moz-range-thumb{width:9px;height:9px;border-radius:50%;background:#2b1c12;border:2px solid #f3ede3;box-shadow:0 0 0 1px #2b1c12}
#mx .mxb-demo{display:flex;flex-direction:column;align-items:center}
#mx .mxb-phone{width:var(--pw,172px);padding:6px;border-radius:20px;background:#2b1c12;line-height:0;
  box-shadow:0 1px 1px rgba(43,28,18,.2),0 8px 18px -8px rgba(43,28,18,.55)}
#mx .mxb-phone video{display:block;width:100%;height:auto;aspect-ratio:480/640;border-radius:14px;background:#d8d3cb;object-fit:cover;margin:0}
#mx .mxb-count{margin-top:6px;font-style:italic;font-size:14px;color:#4a3826;white-space:nowrap;font-variant-numeric:lining-nums}
#mx .mxb-demo .mxb-cap2{white-space:normal;max-width:var(--pw,172px);text-align:center;text-wrap:balance;line-height:1.3;margin-top:10px}
@container (max-width:560px){
  #mx .mxb-card{padding:36px 26px 32px}
  #mx .mxb-scan{display:none}
  #mx a.mxb-go{display:inline-block}
  #mx .mxb-stackwrap{--sw:min(220px,60vw)}
  #mx .mxb-title{font-size:23px}
  #mx .mxb-phone{--pw:min(230px,62vw)}
}
@media (prefers-reduced-motion:reduce){#mx .mxb-fly{transition:none}}`;

  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function head(kicker, title, sub) {
    return `<p class="mxb-kicker"><span>${kicker[0]}</span> · ${kicker[1]}</p>
<p class="mxb-title">${title}</p><p class="mxb-sub">${sub}</p><div class="mxb-rule"></div>`;
  }

  function scan(url, qr, label, cap) {
    return `<div class="mxb-scan">
<a class="mxb-qr" href="${url}" target="_blank" rel="noopener" aria-label="${label}"><img src="${BASE}${qr}" alt="QR code for ${cap}" width="156" height="156" loading="lazy"></a>
<p class="mxb-cap">Scan with your phone</p>
<a class="mxb-url" href="${url}" target="_blank" rel="noopener">${cap}</a></div>`;
  }

  function booth() {
    const card = el('div', 'mxb-card mxb-booth', head(['No. I', 'The Polaroid Booth'],
      'Become a Living Artwork', 'take a picture · it comes back as a silkscreen'));
    const body = el('div', 'mxb-body');
    const wrap = el('div', 'mxb-stackwrap');
    const stack = el('div', 'mxb-stack');
    stack.setAttribute('role', 'button');
    stack.tabIndex = 0;
    const n = POLAROIDS.length;
    const at = (i) => ((i % n) + n) % n;
    const url = (i) => `${BASE}polaroids/${POLAROIDS[at(i)]}.webp`;
    const name = (i) => (/^\d+$/.test(POLAROIDS[at(i)]) ? `No. ${POLAROIDS[at(i)]}` : '');
    // three cards make the stack: the one on top and two showing behind it
    const tilt = [-2.5, 3, -4.5];
    const slots = tilt.map((deg, k) => {
      const img = el('img', 'mxb-pol');
      img.width = 480; img.height = 570; img.decoding = 'async'; img.alt = '';
      img.style.zIndex = String(3 - k);
      img.style.transform = `translate(${k * 3}px, ${k * 2}px) rotate(${deg}deg)`;
      return img;
    });
    const flyer = el('img', 'mxb-pol mxb-fly');
    flyer.alt = ''; flyer.style.zIndex = '4'; flyer.style.transform = slots[0].style.transform;
    stack.append(...slots.slice().reverse(), flyer);
    const range = el('input', 'mxb-range');
    Object.assign(range, { type: 'range', min: 0, max: n - 1, step: 1, value: 0 });
    range.setAttribute('aria-label', `Booth Polaroids, ${n} in all`);
    const count = el('p', 'mxb-count');
    let cur = 0, busy = false, hold = 0, seen = false, over = false, loadedAll = false;

    function show(i) {
      cur = at(i);
      slots.forEach((img, k) => { const u = url(cur + k); if (img.getAttribute('src') !== u) img.src = u; });
      const no = name(cur);
      slots[0].alt = `Booth Polaroid${no ? ' ' + no : ''}, Moments of the Unknown`;
      range.value = String(cur);
      count.textContent = `${no ? no + ' · ' : ''}${cur + 1} of ${n}`;
      stack.setAttribute('aria-label', `Polaroid${no ? ' ' + no : ''} from the booth, ${cur + 1} of ${n}. Press to see the next one.`);
      new Image().src = url(cur + 3);
    }
    function next() {                       // the top Polaroid flies off and the next one is underneath
      if (busy) return;
      busy = true;
      flyer.src = slots[0].src;
      flyer.style.display = 'block';
      void flyer.offsetWidth;
      flyer.classList.add('out');
      show(cur + 1);
      setTimeout(() => { flyer.style.display = 'none'; flyer.classList.remove('out'); busy = false; }, 560);
    }
    function loadAll() {                     // once someone is looking, fetch the rest so skimming is smooth
      if (loadedAll) return;
      loadedAll = true;
      POLAROIDS.forEach((_, i) => { new Image().src = url(i); });
    }
    const touched = () => { hold = Date.now(); loadAll(); };

    // skim: moving the mouse across the stack runs through all of them
    let down = null;
    stack.addEventListener('pointermove', (e) => {
      const r = stack.getBoundingClientRect();
      if (e.pointerType === 'mouse' && !down) {
        const i = Math.min(n - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * n)));
        if (i !== cur && !busy) show(i);
        touched();
      } else if (down) {                     // a finger dragging sideways does the same
        const steps = Math.round((down.x - e.clientX) / 14);
        if (Math.abs(down.x - e.clientX) > 6) down.moved = true;
        if (down.moved && at(down.i + steps) !== cur) show(down.i + steps);
        touched();
      }
    });
    stack.addEventListener('pointerdown', (e) => {
      down = { x: e.clientX, i: cur, moved: false };
      if (e.pointerType !== 'mouse') stack.setPointerCapture(e.pointerId);
    });
    const up = () => { if (down && !down.moved) next(); down = null; touched(); };
    stack.addEventListener('pointerup', up);
    stack.addEventListener('pointercancel', () => { down = null; });
    stack.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); next(); touched(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1); touched(); }
    });
    range.addEventListener('input', () => { show(Number(range.value)); touched(); });
    stack.addEventListener('pointerenter', () => { over = true; loadAll(); });
    stack.addEventListener('pointerleave', () => { over = false; });

    // turns on its own while it is on screen; any touch holds it for a while
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { seen = es.some((e) => e.isIntersecting); if (seen) setTimeout(loadAll, 2500); })
        .observe(stack);
    } else seen = true;
    const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!still) setInterval(() => {
      if (seen && !over && !down && !document.hidden && Date.now() - hold > FLIP_MS * 2) next();
    }, FLIP_MS);

    show(Math.floor(Math.random() * n));   // a different Polaroid on top each time the page loads
    wrap.append(stack, range, count);
    body.appendChild(wrap);
    body.insertAdjacentHTML('beforeend', scan(BOOTH, 'qr-booth.svg', 'Open the Polaroid booth', 'genie.art/justin'));
    card.appendChild(body);
    card.insertAdjacentHTML('beforeend',
      `<a class="mxb-go" href="${BOOTH}" target="_blank" rel="noopener">Take yours &rarr;</a>`);
    return card;
  }

  function viewer() {
    const card = el('div', 'mxb-card mxb-viewer', head(['No. II', 'Augmented Reality'],
      'See the Paintings Come Alive', 'point at any painting · sound on'));
    const body = el('div', 'mxb-body');
    // a 10-second sample: the viewer finds No. 108 (Justin's father in the pool with Jaxon) on a wall, the film plays over it,
    // and the Film slider goes down so the painting shows through, then back up
    const demo = el('div', 'mxb-demo');
    const phone = el('div', 'mxb-phone');
    const video = el('video');
    Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'none',
      poster: `${BASE}ar-demo.jpg`, width: 480, height: 640 });
    video.setAttribute('muted', ''); video.setAttribute('playsinline', '');
    video.setAttribute('aria-label', 'Sample: the AR viewer playing the film of No. 108, Being Present Is the Best Medicine, over the painting, with the Film slider turned down and up');
    video.src = new URL(`../media/site/ar-demo.mp4?v=${DEMO_V}`, BASE).href;
    phone.appendChild(video);
    demo.append(phone, el('p', 'mxb-count mxb-cap2', 'No. 108 · Being Present Is the Best Medicine'));
    body.appendChild(demo);
    body.insertAdjacentHTML('beforeend', scan(AR, 'qr-ar.svg', 'Open the AR viewer', 'motu-ar.pages.dev'));
    card.appendChild(body);
    card.insertAdjacentHTML('beforeend',
      `<a class="mxb-go" href="${AR}" target="_blank" rel="noopener">Open the AR viewer &rarr;</a>`);
    // plays only while it is on screen (and not at all for people who ask for less motion)
    const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const play = (on) => { if (on && !still) { const p = video.play(); if (p) p.catch(() => {}); } else video.pause(); };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => play(es.some((e) => e.isIntersecting)), { threshold: 0.2 }).observe(video);
    } else play(true);
    document.addEventListener('visibilitychange', () => { if (document.hidden) video.pause(); });
    return card;
  }

  function mount() {
    const mx = document.getElementById('mx');
    if (!mx) return false;
    if (mx.querySelector('.mxb')) return true;
    const nav = mx.querySelector('nav.mx-nav');
    const ledes = mx.querySelectorAll('p.mx-lede');
    const anchor = nav || (ledes.length && ledes[ledes.length - 1].nextSibling);
    if (!anchor) return false;
    // the earlier side QR (Dec 19) gives way to the banners
    mx.querySelectorAll('.mx-ar').forEach((n) => n.remove());
    mx.querySelectorAll('.mx-ar-p').forEach((n) => n.classList.remove('mx-ar-p'));
    if (!document.getElementById('mxb-style')) {
      const s = el('style'); s.id = 'mxb-style'; s.textContent = css; document.head.appendChild(s);
    }
    const box = el('div', 'mxb');
    box.setAttribute('aria-label', 'The Polaroid booth and the AR viewer');
    const inner = el('div', 'mxb-in');
    inner.append(booth(), viewer());
    box.appendChild(inner);
    anchor.parentNode.insertBefore(box, anchor);
    return true;
  }

  let tries = 0;
  (function wait() {
    if (mount() || ++tries > 80) return;
    setTimeout(wait, 150);
  })();
})();
