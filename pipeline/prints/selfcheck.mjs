// Recognition check without a camera: query the index with a random quarter of every artwork's own
// feature points (a partial view) and see that each one still comes back as itself.
//
//   node pipeline/prints/selfcheck.mjs [ids to show in detail...]
//
// Prints top-1 accuracy over all artworks and, for the ids given (e.g. the new print and its
// painting), their top 3. A new print and its painting should not appear in each other's top 3.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readTargetPoints } from '../build-index.mjs';
import { deserializeIndex, bagOfWords, scoreBag, topK } from '../../src/ar/recognizer.js';

const PUB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public');
const watch = process.argv.slice(2);
const m = JSON.parse(fs.readFileSync(path.join(PUB, 'manifest.json'), 'utf8'));
const b = fs.readFileSync(path.join(PUB, 'index.bin'));
const idx = deserializeIndex(new Uint8Array(b.buffer, b.byteOffset, b.length));
if (JSON.stringify(idx.ids) !== JSON.stringify(m.artworks.map((a) => a.id))) { console.error('index ids do not match the manifest order: rebuild the index'); process.exit(1); }
let ok = 0; const misses = [];
for (const id of idx.ids) {
  let seed = 7 + id.length * 31 + id.charCodeAt(id.length - 1);
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
  const pts = readTargetPoints(path.join(PUB, 'targets', `${id}.mind`)).filter(() => rnd() < 0.25);
  const top = topK(scoreBag(idx, bagOfWords(idx, pts)), 3).map((t) => [idx.ids[t.index], +t.score.toFixed(3)]);
  if (top[0][0] === id) ok++; else misses.push(`${id} -> ${top[0][0]}`);
  if (watch.includes(id)) console.log(`  ${id.padEnd(18)} ${JSON.stringify(top)}`);
}
console.log(`top-1 ${ok}/${idx.ids.length}${misses.length ? '  misses: ' + misses.join(', ') : ''}`);
process.exit(misses.length ? 2 : 0);
