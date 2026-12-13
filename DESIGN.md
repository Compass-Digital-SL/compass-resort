---
brand: Kottamba (fictional concept; the name is the tropical almond tree)
colors:
  sand: "#F6EEE3"         # ground
  limewash: "#FBF6EF"     # raised surface: panels, form
  hairline: "#E4D6C5"
  ink: "#2A1D17"          # text primary (14.2:1 on sand)
  ink-2: "#5E4A3F"        # text secondary (7.2:1)
  ink-3: "#75604F"        # text muted (5.2:1)
  tile: "#B4432B"         # accent, clay roof tile (4.8:1 on sand; on-tile text 5.3:1)
  tile-deep: "#9A3722"    # accent hover and pressed
  on-tile: "#FFF8F2"
  ok: "#4F6B3A"
  error: "#A3311F"
typography:
  display: { family: Fraunces (variable, SOFT 60-80), weight: 380-420, scale: "display clamp(2.6rem, 6.2vw, 5.6rem) / 1.02 / -0.03em; h2 clamp(1.875rem, 3.2vw, 2.875rem) / 1.08 / -0.02em; h3 1.25rem / 1.25" }
  body: { family: Instrument Sans, weight: 400 and 500, scale: "lead 1.0625-1.25rem / 1.6; body 1.0625rem / 1.6; caption 0.8125-0.875rem" }
spacing: 4px grid (4, 8, 12, 16, 24, 32, 48, 64, 96)
radius: { control: 10px, card: 14px, panel: 18px }
elevation: { panel: "0 1px 0 rgba(42,29,23,.04), 0 18px 40px -24px rgba(74,38,22,.35)" }
motion: { fast: 160ms, medium: 280ms, ease: "cubic-bezier(0.16, 1, 0.3, 1)", scrubbed: none }
breakpoints: { phone: "max-width 767px", small-phone: "max-width 380px" }
---

# Kottamba design notes

**Product.** A fictional cove resort whose tiled pavilions step down a red laterite headland to a
sheltered bay on Sri Lanka's south coast, for couples and small families.

**Character.** Sun-warmed, unhurried, tactile.

**World.** The laterite headland itself: red rock cut into terraces, lime-washed walls, clay roof
tiles, kottamba trees with leaves turning red, a sand cove with outrigger fishing boats. (Dropped as too obvious: the beach umbrella.)

**Moment.** The rendered cove zooming in to each part of the headland, and the dusk chapter where
the light turns coral over the bay. Everything else stays quiet: sand ground, limewash panels, one clay accent.

**Signature.** A sun dial in the corner of the story: a small arc with the sun on it and a clock
that runs from 06:10 to 18:40 as you scroll. The whole page is one day at the cove.

## Hero, 3D and scroll story

- Hero: the whole rendered cove, full bleed, copy on a sand wash at top left.
- 3D: one still (`assets/img/kottamba-cove-*.webp`), rendered from a low-poly 3D model of the
  headland (terraced terrain, sea with sun glint, pavilions, kottamba trees, palms, arrival steps,
  outrigger boats). Harsha asked for an image that looks 3D in place of a moving scene.
- Story: zoom tour. One stop per chapter: the whole cove, the sand and the arrival steps, the pool
  terrace, the pavilions near the top, then back out over the bay. A light colour wash moves the
  image from morning to dusk with the scroll.
- Reduced motion: the image jumps to each chapter's framing without easing.

## Do

- Keep chrome in the neutral ramp; the clay red is for the main action, the roofs and the sun dot.
- Panels sit on limewash with one soft shadow; text never sits directly on a busy part of the scene.
- Sentence case everywhere; buttons are a verb and an object.

## Don't

- No blue or teal accents (the sea is scene colour only), no dark grounds, no glass or blur.
- No prices, ratings, reviews or award lines. Sample pavilion data stays labelled.
- No new display face. Fraunces is this page's alone in the Compass Digital org.
