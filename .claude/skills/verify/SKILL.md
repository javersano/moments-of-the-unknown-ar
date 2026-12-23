---
name: verify
description: "Check a change to the MOTU AR viewer by running the real app in front of a fake phone camera and trying to break it. Use before anything reaches main, because main goes live to collectors. Not for docs alone."
---

Collectors use this viewer on their phones, and **every push to `main` is live within minutes**. So never
push to `main` to try something. Work on a branch: Cloudflare gives each one its own private copy.

Run everything from the repo root.

1. Setup, once per checkout
   ```bash
   npm ci
   node .claude/skills/verify/get-refs.mjs     # pictures of every artwork, into build/refs
   export NODE_PATH=/opt/npm-tools/node_modules # where Claude's workspace keeps Playwright
   ```
2. Always (about 5 minutes)
   ```bash
   node test/range.test.mjs                    # iPhones play nothing without this
   node pipeline/prints/selfcheck.mjs          # every artwork comes back as itself
   npm run build:site && (npx vite preview --port 4173 > /dev/null 2>&1 &) ; sleep 4
   mkdir -p tmp && R=build/refs
   python3 test/make-camera.py tmp/walk.y4m $R/040.jpg $R/bonus-print-125.jpg $R/layers-sites-169a.jpg $R/bonus-henry-flowers.jpg
   node test/e2e.mjs "https://localhost:4173/?debug" tmp/walk.y4m 040,bonus-print-125,layers-sites-169a,bonus-henry-flowers 45
   SEG=90 python3 test/make-camera.py tmp/one.y4m $R/040.jpg
   node .claude/skills/verify/buttons.mjs https://localhost:4173/ tmp/one.y4m 040
   ```
   Put the artworks you changed in the walk. Look at the screenshots in `tmp/e2e`: right film, right title,
   film on the canvas.
3. If you touched `src/ar`, `pipeline`, `public/targets`, `public/index.bin*` or `public/manifest.json`:
   check every artwork, straight on and from the side (about 14 minutes on two cores).
   ```bash
   rm -rf build/check                          # or it reports the results from before your change
   for i in 0 1; do BUDGET=560 node pipeline/check.mjs --shard=$i/2 & done; wait   # repeat until done
   node pipeline/check.mjs --report
   ```
   It stops when BUDGET seconds run out and then **reports a pass on the part it did**. It only counts when
   "artworks checked" equals the number of artworks in the manifest (409 in December 2026).
4. If you touched `src/ar`: how steady the film sits.
   `python3 test/make-shake.py tmp/shake.y4m build/refs/040.jpg && node test/steady.mjs https://localhost:4173/ tmp/shake.y4m`
   Held still should stay under about 1.5 px. The quick flick is always rough here; compare it with `main`.
5. Try to break what you changed: cover the painting and come back, two paintings side by side, dim light
   (`make-shake.py --hard`), Poet Mode while walking to another painting, sound off and on, a slow connection.
6. Push the branch and open a pull request. Cloudflare's check on it links the private copy, usually
   `https://<branch>.motu-ar.pages.dev`. There, `/media/001.mp4` with `Range: bytes=0-1` must answer 206;
   the local preview cannot show that. If this workspace can't reach pages.dev, use a browser.
7. Say what you ran, what it showed, and what nobody has checked. A fake camera is not an iPhone in a gallery:
   ask Justin to open the private copy on his phone and point it at one real painting, sound on, before merging.
8. After merging, open https://motu-ar.pages.dev and check that it starts and serves your change: the
   `assets/index-*.js` name changes with the code, `built` in `manifest.json` with the artworks. If something is wrong, revert the merge first and find out why second.

`public/site` is also loaded by justinaversano.com. If you touch it, check that page too.
