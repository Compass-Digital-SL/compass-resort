# Project handover · Kottamba (compass-resort)

## Replace before a real launch

- Brand name "Kottamba" was chosen by Harsha on 2026-12-13.
- `script.js`, `CONFIG`: holds Compass Digital's own contacts (WhatsApp +94 76 365 1998, info@compassdigital.space, Colombo, Sri Lanka), per Harsha on 2026-12-13, so enquiries from the showcase reach the studio. Replace them with the client's before a real launch. `whatsapp` is digits with country code; `whatsappLabel` is how it is shown.
- `script.js`, `CONFIG.instagram`: empty (Compass Digital's social links are still placeholders), so it is not shown.
- `index.html`, the room list (`data-sample`): Garden room, Pool suite, Sea house are sample data.
- `index.html`, chapter copy: the hall, the rooms and the pool describe the concept, not a real property.
- The five photographs (and `og:image`) are Unsplash stock of other places. A real client's own photos would replace them; each needs a similar opening (gate, doorway, window, pool) for the walk to work, and its opening set in `LAYERS` in `script.js`.
- Logo: the mark in the header and `assets/favicon.svg` is a placeholder drawn for the concept.
- `index.html` canonical, `og:url`, `og:image`, `robots.txt`, `sitemap.xml`: point at compass-resort.vercel.app; change them with a custom domain.

## Photographs

Five free Unsplash photographs, loaded straight from images.unsplash.com (the build environment
cannot download them). Credits are in the footer and in `CREDITS.md`.

## How it is built

Static HTML, CSS and JS. The photos are stacked in a sticky stage. `script.js` maps scroll progress
to a position along the walk (0 = gate, 4 = under). Between two chapters the current photo zooms
into its opening (`LAYERS`: the opening's centre `fx`/`fy` and its size `kw`/`kh`), while the next
photo grows inside that opening with a soft edge until it fills the screen. On a desktop the scene
leans a little toward the pointer. GSAP ScrollTrigger only runs the panel entrances. Reduced motion
jumps straight to each chapter's photo.
