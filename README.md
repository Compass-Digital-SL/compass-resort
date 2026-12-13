# Kottamba · compass-resort

A one-page landing site for **Kottamba**, a fictional beach resort on Sri Lanka's south coast.
It is a Compass Digital portfolio concept: the brand and its rooms are invented, and the site books nothing.

The page is one walk through the resort, told as you scroll: five real photographs, and the camera
moves through an opening in each one into the next. Through the gate, down the hall, through the
room's glass doors, down into the pool and under the water.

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
- `CREDITS.md`: photographs, libraries, fonts and icons with their licences.
- `assets/vendor/`: GSAP and ScrollTrigger copied from their npm packages.

Deployed on Vercel from `main`: https://compass-resort.vercel.app
