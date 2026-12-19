// Link every artwork to its painting on the artist's website.
//
// The website numbers the 366 paintings differently from the viewer (which counts days
// from April 8, 2023), so pipeline/site-numbers.json maps day -> website number. It was
// made by matching all 366 titles one to one. Prints and installation panels link to the
// painting whose film they play (taken from the film's file name, e.g. media/125.mp4);
// anything else links to the page itself.
//
//   node pipeline/site-links.mjs          adds "url" to every entry of public/manifest.json
//   import { siteUrl } from './site-links.mjs'   (used by build.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'motu.config.json'), 'utf8'));
const site = config.site || null;
const numbers = site ? JSON.parse(fs.readFileSync(path.join(ROOT, site.numbers), 'utf8')) : {};

/** The painting (day, "001".."366") an entry belongs to, if any. */
export function paintingOf(e) {
  if (e.collection === '366') return e.id;
  const m = /(?:^|\/)media\/(\d{3})\.mp4(?:\?|$)/.exec(e.video || '');
  return m ? m[1] : null;
}

/** Website URL for a manifest entry (null when no site is configured). */
export function siteUrl(e) {
  if (!site) return null;
  const day = paintingOf(e);
  const n = day && numbers[day];
  return n ? site.page + site.anchor.replace('{n}', n) : site.page;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const file = path.join(ROOT, 'public', 'manifest.json');
  const m = JSON.parse(fs.readFileSync(file, 'utf8'));
  let linked = 0;
  for (const e of m.artworks) { const u = siteUrl(e); if (u) { e.url = u; if (u.includes('#')) linked++; } }
  fs.writeFileSync(file, JSON.stringify(m, null, 1));
  console.log(`${m.artworks.length} artworks: ${linked} link to their painting, ${m.artworks.length - linked} to the page`);
}
