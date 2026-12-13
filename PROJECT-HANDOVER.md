# Project handover · Kottamba (compass-resort)

## Replace before a real launch

- Brand name "Kottamba" was chosen by Harsha on 2026-12-13.
- `script.js` lines 2 to 8, `CONFIG.whatsapp`: WhatsApp number, digits with country code. Empty now, so the form opens WhatsApp without a recipient.
- `script.js`, `CONFIG.email`: reply email. Empty now, so the email button opens a blank recipient.
- `script.js`, `CONFIG.phone`, `CONFIG.address`, `CONFIG.instagram`: empty; the page shows "to be added".
- `index.html`, the pavilion list (`data-sample`): Rock pavilion, Terrace pavilion, Headland house are sample data.
- `index.html`, chapter copy: the pool, the boats and the dinner terrace describe the concept, not a real property.
- `assets/img/kottamba-cove-*.webp` and `assets/og.jpg`: a 3D render made for the concept. Real photographs or a real 3D model of a real property would replace them.
- Logo: the mark in the header and `assets/favicon.svg` is a placeholder drawn for the concept.
- `index.html` canonical, `og:url`, `og:image`, `robots.txt`, `sitemap.xml`: point at compass-resort.vercel.app; change them with a custom domain.

## No photographs

Stock photo sites could not be reached from the build environment, so the page carries no
photographs. The 3D-rendered cove is the imagery. If real or licensed photos are
added later, list each one in `CREDITS.md` with its licence.

## How it is built

Static HTML, CSS and JS. The cove is one image in a sticky stage. `script.js` maps scroll progress
to the chapter stops in `STOPS` (spot in the image, zoom, where the spot lands on screen) and moves
the image with a CSS transform; `STOPS.narrow` frames it for phones. GSAP ScrollTrigger only runs
the panel entrances. To change the framing of a chapter, edit its stop. To re-render the image,
see `tools/render/README.md`.
