# Kottamba · compass-resort

A one-page landing site for **Kottamba**, a fictional cove resort on Sri Lanka's south coast.
It is a Compass Digital portfolio concept: the brand, its pavilions and its scene are invented, and
the site books nothing.

The page is one day at the cove told as you scroll: one 3D-rendered still of the headland that
zooms from the whole cove to the arrival steps, the rock pool and the pavilions, then back out at dusk.

## Run it

Static files, no build step.

```bash
python3 -m http.server 4173 --bind 127.0.0.1
# open http://127.0.0.1:4173/
npm test
```

## Files

- `index.html`, `style.css`, `script.js`: the page. Contacts live in `CONFIG` at the top of `script.js`.
- `DESIGN.md`: colours, type, spacing, motion and the scene choices.
- `PROJECT-HANDOVER.md`: what to replace before a real launch.
- `CREDITS.md`: libraries, fonts and icons with their licences.
- `assets/vendor/`: GSAP and ScrollTrigger copied from their npm packages.
- `tools/render/`: how the cove image was rendered (see the README there).

Deployed on Vercel from `main`: https://compass-resort.vercel.app
