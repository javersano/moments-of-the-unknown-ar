// Add (or replace) a print or other flat surface in the committed build, playing one of the 366 films.
//
//   node pipeline/prints/add-print.mjs --id bonus-print-125 --from 125 --image print.png --fit fit.json [--title "..."] [--label "From the Prints"]
//
//   --id     artwork id; prints use "bonus-print-<painting>" (add a letter if one painting has several prints)
//   --from   the painting (day 001-366) whose film, sound, Poet text and website link the print shares
//   --image  the flattened print from rectify.py (what the viewer learns to recognise)
//   --fit    fit.json from align.py (or the fit object itself as JSON)
//
// Compiles the target exactly as build.mjs would (1024 px, angle views, dense tracking points),
// writes public/targets/<id>.mind, adds the entry after the other prints (or replaces it in place),
// and rebuilds the recognition index in manifest order. public/ is what Cloudflare serves, so
// committing these four files publishes the print: manifest.json, index.bin, index.bin.gz, targets/<id>.mind.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { readTargetPoints, buildIndex } from '../build-index.mjs';
import { serializeIndex } from '../../src/ar/recognizer.js';
import { siteUrl } from '../site-links.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PUB = path.join(ROOT, 'public');
const arg = (k) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : undefined; };
const id = arg('id'), from = arg('from'), image = arg('image'), fitArg = arg('fit');
if (!id || !from || !image || !fitArg) { console.error('usage: --id <id> --from <001-366> --image <print.png> --fit <fit.json>'); process.exit(1); }
const fitIn = fs.existsSync(fitArg) ? JSON.parse(fs.readFileSync(fitArg, 'utf8')) : JSON.parse(fitArg);
const fit = fitIn.fit || fitIn;
const hashFile = (f) => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex').slice(0, 10);

// 1. target, compiled like the full build
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'print-'));
fs.mkdirSync(path.join(tmp, 'in')); fs.mkdirSync(path.join(tmp, 'out'));
await sharp(image).rotate().resize({ width: 1024, height: 1024, fit: 'inside' }).jpeg({ quality: 92 }).toFile(path.join(tmp, 'in', `${id}.jpg`));
execFileSync(process.execPath, [path.join(ROOT, 'pipeline', 'compile-targets.mjs'), path.join(tmp, 'in'), path.join(tmp, 'out'), '--force'], { stdio: ['ignore', 'inherit', 'inherit'] });
fs.copyFileSync(path.join(tmp, 'out', `${id}.mind`), path.join(PUB, 'targets', `${id}.mind`));

// 2. manifest entry: the print shares its painting's film, sound, Poet text and website link
const m = JSON.parse(fs.readFileSync(path.join(PUB, 'manifest.json'), 'utf8'));
const src = m.artworks.find((a) => a.id === from && a.collection === '366');
if (!src) { console.error(`no painting ${from} in the manifest`); process.exit(1); }
const entry = {
  id, collection: 'bonus', label: arg('label') || 'From the Prints',
  target: `targets/${id}.mind?v=${hashFile(path.join(PUB, 'targets', `${id}.mind`))}`,
  video: src.video, title: arg('title') || src.title, audio: src.audio, diary: src.diary,
  fit: { mode: fit.mode || 'cover', zoom: fit.zoom, dx: fit.dx, dy: fit.dy },
};
for (const k of Object.keys(entry)) if (entry[k] === undefined) delete entry[k];
const url = siteUrl(entry); if (url) entry.url = url;
const at = m.artworks.findIndex((a) => a.id === id);
if (at >= 0) m.artworks[at] = entry;
else m.artworks.splice(m.artworks.map((a) => a.collection).lastIndexOf('bonus') + 1, 0, entry);

// 3. recognition index over every target, in manifest order (the viewer checks the ids match)
const t0 = Date.now();
const { index, bags } = buildIndex(m.artworks.map((a) => readTargetPoints(path.join(PUB, 'targets', `${a.id}.mind`))), {});
const bin = serializeIndex(index, bags, m.artworks.map((a) => a.id));
fs.writeFileSync(path.join(PUB, 'index.bin'), bin);
fs.writeFileSync(path.join(PUB, 'index.bin.gz'), zlib.gzipSync(bin, { level: 9 }));
const v = hashFile(path.join(PUB, 'index.bin'));
m.index = `index.bin.gz?v=${v}`; m.indexRaw = `index.bin?v=${v}`;
m.built = new Date().toISOString();
fs.writeFileSync(path.join(PUB, 'manifest.json'), JSON.stringify(m, null, 1));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${at >= 0 ? 'replaced' : 'added'} ${id} (plays ${from}: "${entry.title}"); ${m.artworks.length} artworks; index ${(bin.length / 1024).toFixed(0)} KB in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
console.log(`commit: public/manifest.json public/index.bin public/index.bin.gz public/targets/${id}.mind`);
