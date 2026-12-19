/* MOTU banners for justinaversano.com/moments-of-the-unknown.
 *
 * Two printed-sign banners under the introduction to the paintings, in the look of the
 * show's signs (parchment, double rules, Playfair, the QR with the M seal in its centre):
 *   No. I   the Polaroid booth  -> genie.art/justin, with a flip-through of booth Polaroids
 *   No. II  the AR viewer       -> motu-ar.pages.dev
 *
 * Loaded by the page's header code injection:
 *   <script src="https://motu-ar.pages.dev/site/banners.js" defer></script>
 * Everything it uses sits next to it in /site/ (fonts, QR codes, Polaroids), so the
 * page needs nothing else. To show more Polaroids, add a 480px-wide webp to
 * /site/polaroids/ and its number to POLAROIDS below.
 */
(() => {
  const me = document.currentScript;
  const BASE = new URL('.', (me && me.src) || 'https://motu-ar.pages.dev/site/').href;
  const BOOTH = 'https://genie.art/justin';
  const AR = 'https://motu-ar.pages.dev';
  const POLAROIDS = ['0125', '0130', '0132', '0134', '0135'];
  const FLIP_MS = 3600;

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
#mx .mxb-stackwrap{display:flex;flex-direction:column;align-items:center}
#mx .mxb-stack{position:relative;width:156px;aspect-ratio:480/570;cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent}
#mx .mxb-stack:focus-visible{outline:1px dashed #2b1c12;outline-offset:8px}
#mx .mxb-pol{position:absolute;inset:0;width:100%;height:100%;margin:0;border:0;display:block;
  box-shadow:0 1px 1px rgba(43,28,18,.18),0 6px 14px -6px rgba(43,28,18,.5);
  transition:transform .55s cubic-bezier(.2,.7,.2,1),opacity .55s ease;will-change:transform}
#mx .mxb-pol.out{transform:translate(70%,-6%) rotate(11deg)!important;opacity:0!important}
#mx .mxb-hint{margin-top:18px;font-style:italic;font-size:14px;color:#4a3826;white-space:nowrap}
@container (max-width:560px){
  #mx .mxb-card{padding:36px 26px 32px}
  #mx .mxb-scan{display:none}
  #mx a.mxb-go{display:inline-block}
  #mx .mxb-stack{width:min(220px,60vw)}
  #mx .mxb-title{font-size:23px}
  #mx .mxb-viewer .mxb-body{display:none}
}
@media (prefers-reduced-motion:reduce){#mx .mxb-pol{transition:none}}`;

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
    const hint = el('p', 'mxb-hint', 'tap to flip through');
    const tilt = [-2.5, 3, -4.5, 1.5, -1];
    const cards = POLAROIDS.map((n) => {
      const img = el('img', 'mxb-pol');
      img.src = `${BASE}polaroids/${n}.webp`;
      img.alt = `Booth Polaroid No. ${n}, Moments of the Unknown`;
      img.width = 480; img.height = 570; img.decoding = 'async'; img.loading = 'lazy';
      stack.appendChild(img);
      return img;
    });
    let order = cards.slice(), busy = false, hold = 0, seen = false, over = false;
    const lay = () => order.forEach((img, k) => {
      img.style.zIndex = String(order.length - k);
      img.style.transform = `translate(${k * 3}px, ${k * 2}px) rotate(${tilt[k % tilt.length]}deg)`;
      img.style.opacity = k < 3 ? '1' : '0';
    });
    const label = () => stack.setAttribute('aria-label',
      `Polaroid No. ${POLAROIDS[cards.indexOf(order[0])]} from the booth. Activate to see the next one.`);
    const flip = () => {
      if (busy) return;
      busy = true;
      const top = order[0];
      top.classList.add('out');
      setTimeout(() => {
        order = order.slice(1).concat(top);
        top.style.transition = 'none';
        top.classList.remove('out');
        lay(); label();
        void top.offsetWidth;
        top.style.transition = '';
        busy = false;
      }, 560);
    };
    lay(); label();
    stack.addEventListener('click', () => { flip(); hold = Date.now(); });
    stack.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); hold = Date.now(); }
    });
    // turns on its own while it is on screen; a tap or hover holds it for a while
    stack.addEventListener('pointerenter', () => { over = true; });
    stack.addEventListener('pointerleave', () => { over = false; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { seen = es.some((e) => e.isIntersecting); }).observe(stack);
    } else seen = true;
    const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!still) setInterval(() => {
      if (seen && !over && !document.hidden && Date.now() - hold > FLIP_MS * 2) flip();
    }, FLIP_MS);
    wrap.append(stack, hint);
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
    const body = el('div', 'mxb-body', scan(AR, 'qr-ar.svg', 'Open the AR viewer', 'motu-ar.pages.dev'));
    card.appendChild(body);
    card.insertAdjacentHTML('beforeend',
      `<a class="mxb-go" href="${AR}" target="_blank" rel="noopener">Open the AR viewer &rarr;</a>`);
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
