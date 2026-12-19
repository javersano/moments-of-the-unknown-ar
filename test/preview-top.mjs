// Record what a print looks like in the viewer, from above with the whole sheet in view:
// one full loop of the film at 100%, then 8 s at 50% to show how it lines up with the print.
//
//   node test/preview-top.mjs <app url> <camera.y4m from scene-cam.py --fill 0.7> <out dir>
//
// The card is hidden so it doesn't cover the bottom of the print. Writes a .webm; make an MP4 with
//   ffmpeg -ss 1.5 -i out/*.webm -t 20 -vf "scale=960:1280:flags=lanczos,format=yuv420p" -c:v libx264 -crf 20 preview.mp4
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const [url, y4m, outDir] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${y4m}`,
  '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-certificate-errors'] });
const ctx = await browser.newContext({ viewport: { width: 480, height: 640 }, deviceScaleFactor: 1, ignoreHTTPSErrors: true,
  recordVideo: { dir: outDir, size: { width: 480, height: 640 } } });
const page = await ctx.newPage();
const t0 = Date.now();
await page.goto(url);
await page.waitForFunction(() => !document.getElementById('start').disabled, null, { timeout: 60000 });
await page.addStyleTag({ content: '#card,#hint{display:none!important}' });
await page.click('#start');
await page.waitForFunction(() => document.body.classList.contains('running') && !document.body.classList.contains('searching'), null, { timeout: 60000 });
const lock = (Date.now() - t0) / 1000;
await page.waitForTimeout(12000);
const half = (Date.now() - t0) / 1000;
await page.evaluate(() => { const s = document.getElementById('opacity'); s.value = 50; s.dispatchEvent(new Event('input')); });
await page.waitForTimeout(8000);
await ctx.close(); await browser.close();
console.log(`locked at ${lock.toFixed(1)} s, 50% from ${half.toFixed(1)} s (recording time); video in ${outDir}`);
