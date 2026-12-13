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

**Product.** A fictional beach resort on Sri Lanka's south coast, for couples and small families.

**Character.** Sun-warmed, unhurried, tactile.

**World.** One walk from the road to the water: the timber gate, the long hall through the main
house, a room with a wall of glass, the pool at the edge of the bay, the tiles under the water.

**Moment.** Each transition: the camera moves into a doorway or window and the next real photo
opens out of it. Everything else stays quiet: sand ground, limewash panels, one clay accent.

**Signature.** The route: a small pill at the foot of the story (Gate, Hall, Room, Pool, Under)
that marks where you are on the walk.

## Hero, imagery and scroll story

- Hero: the gate photo, full bleed, copy on a sand wash at top left.
- Imagery: five real Unsplash photographs, chosen because each has an opening to go through.
  Harsha asked on 2026-12-13 for real photos instead of a 3D render, with the scroll going through
  doors, windows and the pool.
- Story: zoom-through. Each chapter holds on one photo; scrolling on zooms into its opening while
  the next photo grows inside it with a soft feathered edge. The last photo, under the water, sways slowly.
- Depth: on a desktop the scene leans up to about 2 degrees toward the pointer.
- Reduced motion: no easing, no lean, no sway; each chapter jumps to its photo.

## Do

- Keep chrome in the neutral ramp; the clay red is for the main action, the chapter labels and the current step of the route.
- Panels sit on limewash with one soft shadow; text never sits directly on a busy part of the scene.
- Sentence case everywhere; buttons are a verb and an object.

## Don't

- No blue or teal accents (the sea is scene colour only), no dark grounds, no glass or blur.
- No prices, ratings, reviews or award lines. Sample pavilion data stays labelled.
- No new display face. Fraunces is this page's alone in the Compass Digital org.
