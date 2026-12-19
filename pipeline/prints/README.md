# Adding a print (or any flat surface) to the viewer

For anything made from one of the 366 films that isn't the painting itself: silkscreen prints,
gifts to collectors, works on paper. The viewer recognises the surface and plays its film cropped
to the sheet, lined up with the frame it was made from.

## What Justin sends

1. **A photo of the print (the training image).** The whole sheet, as straight-on as possible, in
   even light, with nothing on top of it. A phone photo is fine: the corners are found and the sheet
   is flattened. A flatbed scan is best.
2. **The film (the source).** Which of the 366 it comes from: a number, a date or a Dropbox link
   such as "125. August 10th - 1150.mp4". The viewer's own copy, `public/media/125.mp4`, is what
   gets matched, since that is what plays.

## Steps

Tools need Python 3 with `opencv-python` and `numpy`, and Node with the repo's packages (`npm ci`).

```sh
# 1. flatten the sheet; look at out/check-corners.jpg (the green outline must sit on the paper's edge)
python3 pipeline/prints/rectify.py photo.jpg out/                  # tries to find the sheet itself
python3 pipeline/prints/rectify.py photo.jpg out/ --rough "x,y x,y x,y x,y"   # TL TR BR BL, read off out/find-corners.jpg
#    Anything covering the sheet (tape, a book) should be painted out of out/print.png with nearby ink colour.

# 2. find the frame and crop; look at out/align.jpg (eyes, edges and shadows must line up)
python3 pipeline/prints/align.py out/print.png public/media/125.mp4 out/

# 3. add it: target, manifest entry (sharing the painting's film, sound, Poet text and website link), index
node pipeline/prints/add-print.mjs --id bonus-print-125 --from 125 --image out/print.png --fit out/fit.json

# 4. check
node pipeline/prints/selfcheck.mjs bonus-print-125 125             # every artwork still recognises itself
npx vite build && npx vite preview                                 # then, with the film copied into dist/media if your clone lacks it:
python3 pipeline/prints/scene-cam.py out/print.png /tmp/close.y4m --fill 0.87
python3 pipeline/prints/scene-cam.py out/print.png /tmp/top.y4m --fill 0.70
node test/e2e.mjs "https://localhost:4173/?debug" /tmp/close.y4m bonus-print-125 25     # PASS
node test/hold.mjs "https://localhost:4173/?debug" /tmp/top.y4m 20                       # showing ~95%+
node test/preview-top.mjs https://localhost:4173/ /tmp/top.y4m out/preview/              # overhead video
```

5. **Show Justin** `align.jpg` and the overhead preview (full film at 100%, then 50%), and wait for his
   OK before publishing.
6. **Publish:** commit the four files `add-print.mjs` names
   (`public/manifest.json`, `public/index.bin`, `public/index.bin.gz`, `public/targets/<id>.mind`)
   to `main`. Cloudflare deploys in about 3-4 minutes. Then check that the live manifest has the
   entry and that the live files match the tested ones.
7. **Record it:** in Dropbox → Mac → Desktop → AR Project → `library-additions/<date> <title> print/`,
   save README, the flattened `print-<n>.jpg`, the `.mind`, `bonus-entry.json` (the entry for
   `content/bonus/bonus.json`), the Poet text and the original photo. The full build library must get
   the entry before its next full rebuild, or the print drops out.

## Good to know

- **Fit.** The viewer only crops ("cover", then `zoom`, `dx`, `dy`); it can't rotate. `align.py` finds
  the best upright crop that stays inside the frame. A print screened slightly crooked will be off
  by that angle at its edges.
- **Drift.** The viewer plays the film from 0 s. If the print comes from late in the clip and the
  camera moves, the film won't line up as it fades in. `align.py` reports the drift at 0 s; under
  about 3% of the print's height is invisible.
- **Tracking margin.** Prints from photos hold about 23-25% of their tracking points, just over the
  engine's 20% floor; canvases hold more. A flatbed scan or a clean straight-on photo helps.
- **Testing.** Don't build the fake camera from the raw phone photo: that photo already has
  perspective, and filming it adds a second, impossible one, so tracking fails in the test but not on
  a phone. `scene-cam.py` uses the flattened print instead.
- **Ids.** `bonus-print-<painting>`, with a letter for further prints of the same painting (`bonus-print-125b`).
