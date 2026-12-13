# CPU renderer for the Kottamba still: z-buffer rasteriser + sun shadow map + analytic sky and sea.
import json, sys, math, time
import numpy as np
from PIL import Image

def srgb2lin(h):
    h = h.lstrip('#'); c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

def norm(v): return v / np.linalg.norm(v)

cfg = json.load(open(sys.argv[1]))
OUT = cfg['out']; W, H = cfg['w'], cfg['h']; SS = cfg.get('ss', 1)
RW, RH = W * SS, H * SS
t0 = time.time()

pos = np.fromfile('./out/pos.f32', dtype=np.float32).reshape(-1, 3, 3).astype(np.float64)
col = np.fromfile('./out/col.f32', dtype=np.float32).reshape(-1, 3).astype(np.float64)
cast = np.fromfile('./out/cast.u8', dtype=np.uint8).astype(bool)
N = len(pos)
fn = np.cross(pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0])
ln = np.linalg.norm(fn, axis=1); good = ln > 1e-9
fn[good] /= ln[good, None]

def raster(sx, sy, z, w, h, keep_max, ids=None, idbuf=None, buf=None):
    """sx, sy: (n,3) pixel coords, z: (n,3) value interpolated linearly in screen space."""
    for t in range(len(sx)):
        x = sx[t]; y = sy[t]
        x0 = max(int(math.floor(x.min())), 0); x1 = min(int(math.ceil(x.max())), w - 1)
        y0 = max(int(math.floor(y.min())), 0); y1 = min(int(math.ceil(y.max())), h - 1)
        if x0 > x1 or y0 > y1: continue
        area = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])
        if abs(area) < 1e-12: continue
        px = np.arange(x0, x1 + 1) + 0.5; py = np.arange(y0, y1 + 1)[:, None] + 0.5
        w0 = ((x[1] - px) * (y[2] - py) - (x[2] - px) * (y[1] - py)) / area
        w1 = ((x[2] - px) * (y[0] - py) - (x[0] - px) * (y[2] - py)) / area
        w2 = 1 - w0 - w1
        inside = (w0 >= -1e-9) & (w1 >= -1e-9) & (w2 >= -1e-9)
        if not inside.any(): continue
        zz = w0 * z[t, 0] + w1 * z[t, 1] + w2 * z[t, 2]
        sub = buf[y0:y1 + 1, x0:x1 + 1]
        upd = inside & ((zz > sub) if keep_max else (zz < sub))
        sub[upd] = zz[upd]
        if idbuf is not None: idbuf[y0:y1 + 1, x0:x1 + 1][upd] = ids[t]

# ---------- lighting setup ----------
L = norm(np.array(cfg['sun_dir'], dtype=float))
sun_col = srgb2lin(cfg['sun_color']) * cfg['sun_i']
hemi_sky = srgb2lin(cfg['hemi_sky']) * cfg['hemi_i']; hemi_gnd = srgb2lin(cfg['hemi_ground']) * cfg['hemi_i']
zen = srgb2lin(cfg['zenith']); hor = srgb2lin(cfg['horizon'])
fog_col = hor.copy(); fog_near, fog_far = cfg['fog']

# ---------- shadow map ----------
SM = cfg.get('shadow_res', 4096); ext = cfg.get('shadow_ext', 150.0); sc = np.array(cfg.get('shadow_center', [20, 8, 6]), float)
fwd_s = -L; up0 = np.array([0, 1, 0.0]) if abs(L[1]) < 0.95 else np.array([1, 0, 0.0])
rs = norm(np.cross(fwd_s, up0)); us = np.cross(rs, fwd_s)
cp = pos[cast] - sc
sx = (cp @ rs / ext * 0.5 + 0.5) * SM; sy = (0.5 - cp @ us / ext * 0.5) * SM; sz = cp @ L
smap = np.full((SM, SM), -1e9)
raster(sx, sy, sz, SM, SM, True, buf=smap)
print('shadow map', round(time.time() - t0, 1), 's', flush=True)

# ---------- camera ----------
cam = np.array(cfg['cam'], float); tgt = np.array(cfg['look'], float)
f = norm(tgt - cam); r = norm(np.cross(f, [0, 1, 0])); u = np.cross(r, f)
fy = 1 / math.tan(math.radians(cfg['fov']) / 2); fx = fy * RH / RW
rel = pos - cam
vx = rel @ r; vy = rel @ u; vz = rel @ f
NEAR = 0.6
ok = (vz > NEAR).all(axis=1)
idx = np.nonzero(ok)[0]
sxc = (vx[ok] / vz[ok] * fx * 0.5 + 0.5) * RW
syc = (0.5 - vy[ok] / vz[ok] * fy * 0.5) * RH
invz = 1 / vz[ok]
zbuf = np.zeros((RH, RW)); idb = np.full((RH, RW), -1, dtype=np.int64)
raster(sxc, syc, invz, RW, RH, True, ids=idx, idbuf=idb, buf=zbuf)
print('camera raster', round(time.time() - t0, 1), 's', flush=True)

def aces(c, exposure):
    c = c * exposure / 0.6
    Min = np.array([[0.59719, 0.35458, 0.04823], [0.07600, 0.90834, 0.01566], [0.02840, 0.13383, 0.83777]])
    Mout = np.array([[1.60475, -0.53108, -0.07367], [-0.10208, 1.10813, -0.00605], [-0.00327, -0.07276, 1.07602]])
    c = c @ Min.T
    a = c * (c + 0.0245786) - 0.000090537; b = c * (0.983729 * c + 0.4329510) + 0.238081
    return np.clip((a / b) @ Mout.T, 0, 1)

def to_srgb(c): return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(np.clip(c, 0, None), 1 / 2.4) - 0.055)

def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def hashn(x, z):
    s = np.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - np.floor(s)

def vnoise(x, z):
    xi = np.floor(x); zi = np.floor(z); xf = x - xi; zf = z - zi
    a = hashn(xi, zi); b = hashn(xi + 1, zi); c = hashn(xi, zi + 1); d = hashn(xi + 1, zi + 1)
    uu = xf * xf * (3 - 2 * xf); vv = zf * zf * (3 - 2 * zf)
    return a + (b - a) * uu + (c - a) * vv + (a - b - c + d) * uu * vv

out = np.zeros((RH, RW, 3), dtype=np.float32)
deep = srgb2lin(cfg['deep']); shallow = srgb2lin(cfg.get('shallow','#7FBFB0'))
sun_sky = srgb2lin(cfg['sun_color'])
CH = 256
for y0 in range(0, RH, CH):
    y1 = min(RH, y0 + CH)
    py = (np.arange(y0, y1) + 0.5)[:, None]; px = (np.arange(RW) + 0.5)[None, :]
    ndx = (px / RW - 0.5) * 2 / fx; ndy = (0.5 - py / RH) * 2 / fy
    dirs = f[None, None, :] + ndx[..., None] * r + ndy[..., None] * u
    dlen = np.linalg.norm(dirs, axis=-1); dn = dirs / dlen[..., None]
    zb = zbuf[y0:y1]; ib = idb[y0:y1]
    hit = ib >= 0
    vzv = np.where(hit, 1 / np.where(hit, zb, 1), 1e9)
    dist = vzv * dlen
    # sky
    hgt = np.clip(dn[..., 1], -0.2, 1)
    sky = hor + (zen - hor) * (sstep(0, 0.7, hgt) ** 0.8)[..., None]
    s = np.clip((dn @ L), 0, 1)
    sky = sky + sun_sky * (s ** 12 * 0.35 + s ** 900 * 1.6)[..., None]
    c = sky.copy()
    # geometry
    if hit.any():
        ids = ib[hit]
        n = fn[ids]
        dv = dn[hit]
        flip = (n * dv).sum(-1) > 0
        n[flip] *= -1
        P = cam + dv * dist[hit][:, None]
        alb = col[ids]
        lum = (alb @ np.array([0.2126, 0.7152, 0.0722]))[:, None]
        alb = alb + (lum - alb) * cfg.get('desat', 0.0)
        # shadow lookup with PCF
        q = P + n * 0.35 - sc
        sxs = (q @ rs / ext * 0.5 + 0.5) * SM; sys_ = (0.5 - q @ us / ext * 0.5) * SM; dz = q @ L
        lit = np.zeros(len(ids))
        k = 0
        for ox in (-1.5, -0.5, 0.5, 1.5):
            for oy in (-1.5, -0.5, 0.5, 1.5):
                ix = np.clip((sxs + ox).astype(int), 0, SM - 1); iy = np.clip((sys_ + oy).astype(int), 0, SM - 1)
                lit += (dz + 0.25 >= smap[iy, ix]); k += 1
        lit /= k
        inmap = (sxs > 0) & (sxs < SM) & (sys_ > 0) & (sys_ < SM)
        lit = np.where(inmap, lit, 1.0)
        ndl = np.clip(n @ L, 0, 1)
        hemi = hemi_gnd + (hemi_sky - hemi_gnd) * (0.5 * n[:, 1] + 0.5)[:, None]
        # soft sky occlusion: darker toward the ground in creases (cheap height term)
        light = hemi + sun_col * (ndl * lit)[:, None]
        g = alb / math.pi * light
        fogt = sstep(fog_near, fog_far, dist[hit])[:, None]
        g = g + (fog_col - g) * fogt
        c[hit] = g
    # sea plane y = 0
    with np.errstate(divide='ignore', invalid='ignore'):
        tw = np.where(dn[..., 1] < -1e-4, (0.0 - cam[1]) / dn[..., 1], np.inf)
    wm = (tw < dist) & np.isfinite(tw)
    if wm.any():
        tw_ = tw[wm]; dvw = dn[wm]; Pw = cam + dvw * tw_[:, None]
        nx = (np.sin(Pw[:, 0] * 0.9) + (vnoise(Pw[:, 0] * 0.35, Pw[:, 2] * 1.4) - 0.5) * 2) * 0.03
        nz = (np.cos(Pw[:, 2] * 1.1 + Pw[:, 0] * 0.2) + (vnoise(Pw[:, 0] * 1.3 + 7, Pw[:, 2] * 0.5) - 0.5) * 2) * 0.035
        nw = np.stack([nx, np.ones_like(nx), nz], -1); nw /= np.linalg.norm(nw, axis=-1)[:, None]
        v = -dvw
        fres = (1 - np.clip((nw * v).sum(-1), 0, 1)) ** 3
        shore = sstep(150, 30, Pw[:, 2])
        base = deep + (shallow - deep) * (shore * 0.6)[:, None]
        skyc = hor + (zen - hor) * 0.4
        wc = base + (skyc - base) * (cfg.get('sky_mix',0.12) + fres * 0.55)[:, None]
        rr = 2 * (nw * L).sum(-1)[:, None] * nw - L
        spec = np.clip((rr * v).sum(-1), 0, 1) ** 140
        wc = wc + sun_sky * (spec * 1.4)[:, None]
        # shoreline foam where the sea is shallow over the sand
        behind = c[wm]
        alpha = cfg.get('wa0',0.86) + (0.98 - cfg.get('wa0',0.86)) * np.clip(fres + (1 - shore) * 0.4, 0, 1)
        depth_below = np.where(hit[wm], dist[wm] - tw_, 50)
        alpha = alpha * sstep(0.0, 1.5, depth_below)
        foam = (1 - sstep(0.0, 0.9, depth_below)) * (vnoise(Pw[:, 0] * 0.8, Pw[:, 2] * 0.8) > 0.35)
        wc = wc + (np.array([0.95, 0.93, 0.88]) - wc) * (foam * 0.55)[:, None]
        alpha = np.maximum(alpha, foam * 0.7)
        fogt = sstep(fog_near, fog_far, tw_)[:, None]
        wc = wc + (fog_col - wc) * fogt
        c[wm] = behind + (wc - behind) * alpha[:, None]
    out[y0:y1] = to_srgb(aces(c, cfg.get('exposure', 1.05)))
print('shade', round(time.time() - t0, 1), 's', flush=True)
img = Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8))
if SS > 1: img = img.resize((W, H), Image.LANCZOS)
img.save(OUT)
print('saved', OUT, img.size, round(time.time() - t0, 1), 's')
