// How well does the viewer lock onto and hold an artwork? Real app, headless Chrome, fake camera.
//
//   node test/hold.mjs <app url> <camera.y4m> [seconds=20]
//
// The app must be built and served (npx vite build && npx vite preview), and opened with ?debug.
// Prints the share of time the film is showing and the tracker is locked, and the share of the
// artwork's tracking points that hold. The engine lets go below 20%, so about 23% or more is a
// workable lock; prints from photos usually sit at 22-25%, painted canvases higher.
// Headless Chrome runs at 5-8 fps, slower than a phone, so treat the numbers as a floor.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const [url, y4m, secs = '20'] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${y4m}`,
  '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-certificate-errors'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, ignoreHTTPSErrors: true });
await page.goto(url);
await page.waitForFunction(() => !document.getElementById('start').disabled, null, { timeout: 60000 });
await page.click('#start');
const t0 = Date.now(); const rows = []; let first = null;
while (Date.now() - t0 < +secs * 1000) {
  await page.waitForTimeout(150);
  const s = await page.evaluate(() => {
    const e = window.__motu && window.__motu.engine; const st = e && e.state;
    const a = window.__motu && window.__motu.current;
    return st ? { tr: st.tracking, m: st.matched, p: st.points, sh: st.showing, id: a && a.id } : null;
  });
  if (s && s.m !== undefined) { rows.push(s); if (s.sh && first === null) first = (Date.now() - t0) / 1000; }
}
await browser.close();
if (!rows.length) { console.log('never matched anything'); process.exit(1); }
const pct = (f) => Math.round(100 * rows.filter(f).length / rows.length);
const share = rows.reduce((s, r) => s + (r.p ? r.m / r.p : 0), 0) / rows.length;
console.log(`artwork ${rows[rows.length - 1].id}: first shown ${first === null ? 'never' : first.toFixed(1) + ' s'}, showing ${pct((r) => r.sh)}%, locked ${pct((r) => r.tr)}%, points held ${Math.round(100 * share)}%`);
