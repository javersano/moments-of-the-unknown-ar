#!/usr/bin/env node
// Fills build/refs with a picture of every artwork, so the checks run on a fresh clone. The painting
// photos themselves (content/) are not in this repository.
//
//   node .claude/skills/verify/get-refs.mjs
//
// The 366 paintings come from the public repository javersano/motu-images. Everything else (prints,
// flowers, scrolls) is taken from the small greyscale picture stored inside its trained target, which is
// about the size a phone sees it. Pictures already in build/refs, such as those a full build made, stay.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as msgpack from '@msgpack/msgpack';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const REFS = path.join(ROOT, 'build/refs'), IMAGES = path.join(ROOT, 'build/motu-images');
const { artworks } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/manifest.json'), 'utf8'));
// motu-images is numbered like the website, not like the viewer
const siteNumber = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline/site-numbers.json'), 'utf8'));
fs.mkdirSync(REFS, { recursive: true });

const todo = artworks.filter((a) => !fs.existsSync(path.join(REFS, `${a.id}.jpg`)));
if (todo.some((a) => a.collection === '366') && !fs.existsSync(path.join(IMAGES, 'paintings/1200'))) {
  const git = (...args) => execFileSync('git', args, { stdio: 'inherit' });
  git('clone', '--quiet', '--depth', '1', '--filter=blob:none', '--sparse', 'https://github.com/javersano/motu-images', IMAGES);
  git('-C', IMAGES, 'sparse-checkout', 'set', 'paintings/1200');
}
let photos = 0, stored = 0;
for (const a of todo) {
  const out = path.join(REFS, `${a.id}.jpg`);
  if (a.collection === '366') {
    await sharp(path.join(IMAGES, 'paintings/1200', `${siteNumber[a.id] ?? siteNumber[+a.id]}.webp`)).resize({ width: 1024, height: 1024, fit: 'inside' }).jpeg({ quality: 92 }).toFile(out);
    photos++;
  } else {
    const { trackingData } = msgpack.decode(fs.readFileSync(path.join(ROOT, 'public', a.target.split('?')[0]))).dataList[0];
    const big = trackingData.reduce((x, y) => (y.width > x.width ? y : x));
    await sharp(Buffer.from(big.data), { raw: { width: big.width, height: big.height, channels: 1 } })
      .resize({ width: 1024, height: 1024, fit: 'inside', kernel: 'lanczos3' }).jpeg({ quality: 92 }).toFile(out);
    stored++;
  }
}
console.log(`build/refs: ${photos} from photos, ${stored} from trained targets, ${artworks.length - todo.length} already there`);
