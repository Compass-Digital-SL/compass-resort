# How the cove image was rendered

The page shows one still, `assets/img/kottamba-cove-*.webp`. It is a render of the low-poly
three.js scene that the first version of this page drew live (commit `245c585`), with kottamba
trees added. Nothing here runs on the site.

1. `export.mjs` builds that scene in Node (jsdom, real three.js r171, a renderer that draws nothing)
   and writes every triangle with its colour to `out/`.
2. `render.py` (NumPy and Pillow) draws it on the CPU: a depth-buffer rasteriser, a sun shadow map,
   sky and sea worked out per pixel, ACES tone mapping. Settings are in `render-config.json`
   (camera, sun, colours, size). The full image is drawn at 8000x5000 and scaled to 4000x2500.

```bash
git worktree add /tmp/scene 245c585
cp /tmp/scene/assets/vendor/three.module.min.js /tmp/scene/assets/vendor/three.core.min.js tools/render/
cd tools/render && mkdir -p out
npm i --no-save jsdom
SCENE_DIR=/tmp/scene node export.mjs
python3 render.py render-config.json
```

Then save `out/kottamba-cove.png` as WebP at 4000, 2400 and 400 pixels wide.
