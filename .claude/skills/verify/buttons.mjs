#!/usr/bin/env node
// Presses every button in the viewer while a fake camera looks at one painting, and checks what a visitor
// would notice: the film plays, exactly one thing is heard, the reading outlives the film's loop, a photo
// and a recording come out, and a blocked camera or a missing film is handled.
//
//   SEG=90 python3 test/make-camera.py tmp/one.y4m build/refs/040.jpg
//   node .claude/skills/verify/buttons.mjs <app url> tmp/one.y4m 040
//
// Needs Playwright (NODE_PATH=/opt/npm-tools/node_modules in Claude's workspace). Exit 1 if anything fails.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const [base, y4m, id] = process.argv.slice(2);
const url = `${base}${base.includes('?') ? '&' : '?'}debug`;
const fails = [];
const ok = (cond, what) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`); if (!cond) fails.push(what); };
const flags = ['--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-certificate-errors'];
const camera = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${y4m}`];

async function open(args, before) {
  const browser = await chromium.launch({ args: [...flags, ...args] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, ignoreHTTPSErrors: true, acceptDownloads: true });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  if (before) await before(page);
  await page.goto(url);
  await page.waitForFunction(() => !document.getElementById('start').disabled, null, { timeout: 90000 });
  await page.click('#start');
  return { page, errors, close: () => browser.close() };
}
const inView = (page) => page.waitForFunction((want) => !document.body.classList.contains('searching') && window.__motu?.current?.id === want, id, { timeout: 60000 });
/** What a visitor would hear and see right now. */
const now = (page) => page.evaluate(() => {
  const m = window.__motu.media, n = m.narration, name = (el) => (el === n ? 'reading' : el === m.film ? 'film' : 'another film');
  return {
    heard: [...m.pool, n].filter((el) => !el.muted && !el.paused).map(name).join('+') || 'nothing',
    film: m.film && { t: m.film.currentTime, length: m.film.duration, paused: m.film.paused },
    reading: { t: n.currentTime, length: n.duration, paused: n.paused },
    poet: document.body.classList.contains('poet-open'), folded: document.body.classList.contains('poet-min'),
  };
});
const press = (page, sel) => page.click(sel, { timeout: 5000 });

// ---- a normal visit
{
  const { page, errors, close } = await open(camera);
  await inView(page);
  await page.waitForTimeout(1500);
  let a = await now(page); await page.waitForTimeout(1000); let b = await now(page);
  ok(a.film && !b.film.paused && a.film.t !== b.film.t, 'the film plays');
  ok(b.heard === 'film', `only the film is heard (${b.heard})`);
  const link = await page.getAttribute('#title a', 'href').catch(() => null);
  ok(/^https:\/\/www\.justinaversano\.com\//.test(link || ''), `the title links to the painting (${link})`);

  await press(page, '#sound-btn'); ok((await now(page)).heard === 'nothing', 'Sound off: silence');
  await press(page, '#sound-btn'); ok((await now(page)).heard === 'film', 'Sound on: the film is back');
  await page.fill('#opacity', '40'); ok(await page.textContent('#opacity-value') === '40%', 'the Film slider moves');
  await page.fill('#opacity', '100');

  await press(page, '#poet-btn'); await page.waitForTimeout(1500);
  a = await now(page);
  ok(a.poet && (await page.textContent('#diary-body')).trim().length > 20, 'Poet: the journal opens with its text');
  ok(a.heard === 'reading', `Poet: only the reading is heard (${a.heard})`);
  const loop = Math.min(20, a.film.length + 3);
  await page.waitForTimeout(loop * 1000);
  b = await now(page);
  ok(b.heard === 'reading' && b.reading.t - a.reading.t > loop * 0.8, `Poet: the reading plays through the film's loop (${(b.reading.t - a.reading.t).toFixed(1)} s of ${loop.toFixed(1)} s)`);
  await press(page, '#diary-min'); await page.waitForTimeout(400);
  a = await now(page); ok(a.folded && a.heard === 'reading', 'Poet: folds to a bar and keeps reading');
  await press(page, '#bar-play'); await page.waitForTimeout(500); ok((await now(page)).reading.paused, 'Poet: pause stays paused');
  await press(page, '#bar-play'); await page.waitForTimeout(500); ok(!(await now(page)).reading.paused, 'Poet: play carries on');
  await press(page, '#bar-close'); await page.waitForTimeout(500);
  a = await now(page); ok(!a.poet && a.heard === 'film', `Poet: closing brings the film's sound back (${a.heard})`);

  for (const [name, start] of [['Photo', () => press(page, '#shot-btn')], ['Record', async () => { await press(page, '#record-btn'); await page.waitForTimeout(3000); await press(page, '#record-btn'); }]]) {
    const file = page.waitForEvent('download', { timeout: 20000 }).catch(() => null);
    await start();
    const d = await file, size = d ? fs.statSync(await d.path()).size : 0;
    ok(size > 20000, `${name} saves a file (${d ? d.suggestedFilename() : 'none'}, ${Math.round(size / 1024)} KB)`);
  }
  ok(errors.length === 0, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await close();
}
// ---- the visitor's camera is blocked
{
  const { page, errors, close } = await open([], (p) => p.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('blocked', 'NotAllowedError'); };
  }));
  await page.waitForTimeout(1500);
  ok(/retry/i.test(await page.textContent('#start')) && /blocked/i.test(await page.textContent('#intro-note')), 'a blocked camera says how to allow it');
  ok(errors.length === 0, 'a blocked camera causes no page errors');
  await close();
}
// ---- the film can't be downloaded
{
  const { page, errors, close } = await open(camera, (p) => p.route('**/media/**', (r) => r.fulfill({ status: 404, body: '' })));
  await inView(page).then(() => ok(true, 'with its film missing, the painting is still found and named'), () => ok(false, 'with its film missing, the painting should still be found and named'));
  await page.waitForTimeout(1500);
  ok(errors.length === 0, `a missing film causes no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await close();
}
console.log(fails.length ? `\n${fails.length} FAILED` : '\nall buttons pass');
process.exit(fails.length ? 1 : 0);
