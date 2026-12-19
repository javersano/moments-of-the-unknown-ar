# /site — the banners on justinaversano.com

Two printed-sign banners shown under the introduction to the paintings on
https://www.justinaversano.com/moments-of-the-unknown, in the look of the show's signs:

- **No. I · The Polaroid Booth** links to https://genie.art/justin and flips through Polaroids from the booth.
- **No. II · Augmented Reality** links to this viewer, https://motu-ar.pages.dev, and plays a 10-second sample of it:
  No. 108, Justin's father in the pool, coming alive (`../media/site/ar-demo.mp4`, poster `ar-demo.jpg`; made by
  `pipeline/site/ar-demo.py`). The video sits under
  `/media/` so it gets the byte-range support iPhones need.

The page loads them with one line in its header code injection:

```html
<script src="https://motu-ar.pages.dev/site/banners.js" defer></script>
```

| File | What it is |
| --- | --- |
| `banners.js` | Builds both banners and places them before the floor navigation. Styles are inside it. |
| `polaroids/` | Booth Polaroids, 480 × 570 webp. Each page load opens the stack on a random one; they run a few favourites first, then the rest by number. Visitors flip it with a tap, skim it by moving the mouse across it, or use the slider under it. |
| `qr-booth.svg`, `qr-ar.svg` | The QR codes from the printed signs, with the M seal in the centre. |
| `fonts/` | Playfair Display and Playfair Display SC (SIL Open Font License, `OFL.txt`). |

To show another Polaroid, save it as `polaroids/NNNN.webp` (480 × 570) and add `'NNNN'` to
`POLAROIDS` at the top of `banners.js`, where it should appear in the order. On phones the QR codes are hidden and each banner shows a
button instead, since a phone cannot scan its own screen.

The Polaroids and the QR artwork are © Justin Aversano, all rights reserved, like the rest of
the artwork in this repository.
