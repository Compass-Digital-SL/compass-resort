# Project handover · Rathgala (compass-resort)

## Replace before a real launch

- Brand name "Rathgala" is proposed and needs sign-off (`index.html`, `script.js` summary text, `assets/og.jpg`).
- `script.js` lines 2 to 8, `CONFIG.whatsapp`: WhatsApp number, digits with country code. Empty now, so the form opens WhatsApp without a recipient.
- `script.js`, `CONFIG.email`: reply email. Empty now, so the email button opens a blank recipient.
- `script.js`, `CONFIG.phone`, `CONFIG.address`, `CONFIG.instagram`: empty; the page shows "to be added".
- `index.html`, the pavilion list (`data-sample`): Rock pavilion, Terrace pavilion, Headland house are sample data.
- `index.html`, chapter copy: the pool, the boats and the dinner terrace describe the concept, not a real property.
- `assets/img/scene-poster.webp` and `assets/og.jpg`: illustrated stand-ins drawn for the concept. Real photographs of a real property would replace them.
- Logo: the mark in the header and `assets/favicon.svg` is a placeholder drawn for the concept.
- `index.html` canonical, `og:url`, `og:image`, `robots.txt`, `sitemap.xml`: point at compass-resort.vercel.app; change them with a custom domain.

## No photographs

Stock photo sites could not be reached from the build environment, so the page carries no
photographs. The 3D scene and the illustrated still are the imagery. If real or licensed photos are
added later, list each one in `CREDITS.md` with its licence.

## How it is built

Static HTML, CSS and JS. three.js draws the scene in `script.js` (`startScene`); GSAP ScrollTrigger
maps scroll progress to the camera path and the time of day. Under reduced motion, without WebGL or
on a low-power phone the page adds `no-3d` to `<html>` and shows the still image instead.
