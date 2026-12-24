# Renders the showroom backdrop: lit ceiling, back wall with downlights, polished floor. Run from the repo root.
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
CAM, CEIL, DEPTH, SIDE = 1.5, 4.6, 14., 10.5
def ss(x, a, b): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def shade(dx, dy, oy, oz, dz=1.):
    """Colour seen along rays from (0, oy, oz). dx, dy per unit of z."""
    tw = DEPTH - oz; big = 1e9
    tc = np.where(dy > 1e-6, (CEIL - oy) / np.maximum(dy, 1e-6), big)
    ox = 0
    ts = SIDE / np.maximum(np.abs(dx), 1e-6)
    t = np.minimum(np.minimum(tw, tc), ts - (oz if np.isscalar(oz) else 0))
    return t, tw, tc, ts
def room(x0, y0, z0, dx, dy):
    tw = DEPTH - z0
    tc = np.where(dy > 1e-6, (CEIL - y0) / np.maximum(dy, 1e-6), 1e9)
    ts = np.where(np.abs(dx) > 1e-6, (np.sign(dx) * SIDE - x0) / np.where(np.abs(dx) > 1e-6, dx, 1), 1e9)
    t = np.minimum(np.minimum(tw, tc), ts); x, y, z = x0 + dx * t, y0 + dy * t, z0 + t
    wall, ceil, side = (t == tw), (t == tc) & (t < tw), (t == ts) & (t < tw) & (t < tc)
    # back wall: brighter near the ceiling, scallops from downlights, slim vertical panel joints
    near = np.exp(-(CEIL - y) / 1.5); L = .055 + .17 * near
    for c in np.arange(-9, 9.1, 3):
        w = .28 + (CEIL - y) * .42; L = L + .20 * np.exp(-((x - c) / w) ** 2) * np.exp(-(CEIL - y) / 2.0)
    j = np.abs((x + 1.5) % 3 - 1.5); L = np.where(wall, L * (1 - .5 * np.exp(-(j / .018) ** 2)), L)
    # side walls: vertical light fins
    S = .05 + .12 * near; fin = np.abs((z + .9) % 1.8 - .9); S = S + 1.5 * (1 - ss(fin, .025, .05)) * ss(y, .5, .6) * (1 - ss(y, 4.0, 4.1)); S = S + .10 * np.exp(-(fin / .3) ** 2)
    # ceiling: long light panels in rows, glow round them
    C = np.full_like(x, .03)
    for zz in (10.2, 11.7, 13.1):  # nothing above the menu bar, so its text stays readable
        a = np.abs(z - zz); seg = np.abs((x + 1.75) % 3.5 - 1.75)
        C = C + 2.4 * (1 - ss(a, .12, .17)) * (1 - ss(seg, 1.42, 1.47)); C = C + .16 * np.exp(-(a / .45) ** 2)
    v = np.where(ceil, C, np.where(side, S, L)); return v
def render(W, H, horizon, f, out):
    ss2 = 2; w, h = W * ss2, H * ss2
    yy, xx = np.mgrid[0:h, 0:w]; u = (xx + .5 - w / 2) / h / f; v = (horizon - (yy + .5) / h) / f
    up = room(0., CAM, 0., u, v)
    d = np.where(v < -1e-4, -CAM / np.minimum(v, -1e-4), 1e9); fx = u * d; hit = (v < 0) & (d < DEPTH) & (np.abs(fx) < SIDE)
    refl = room(fx, np.zeros_like(fx), np.where(hit, d, 0), u, -v)
    refl = np.minimum(refl, 1.6); far = np.clip(d / DEPTH, 0, 1)
    soft = G(refl, (h * .012, h * .004)); fres = .10 + .42 * far ** 1.6
    pool = .035 + .10 * np.exp(-((fx) / 6.5) ** 2) * np.exp(-((d - 8) / 4.5) ** 2)
    rng = np.random.default_rng(3); fleck = G(rng.random((h, w)), 1.1); fleck = np.clip((fleck - fleck.mean()) / fleck.std() - 2.3, 0, 2) * .035
    floor = soft * fres + pool + fleck * (1 - far)
    # side wall below the horizon keeps the side shading
    below = np.where((v < 0) & ~hit, room(0., CAM, 0., u, v), 0); I = np.where(hit, floor, np.where(v < 0, below, up))
    bloom = G(np.clip(I - .7, 0, 2), h * .012) * .9 + G(np.clip(I - .7, 0, 2), h * .05) * 1.5
    I = I + bloom; I = 1 - np.exp(-I * 1.25)
    I = I[:h // 2 * 2, :w // 2 * 2].reshape(H, 2, W, 2).mean((1, 3)); I = I ** .92 + rng.normal(0, .004, (H, W))
    rgb = np.stack([I * .985, I * .99, I * 1.03], -1); Image.fromarray((rgb.clip(0, 1) * 255).astype('uint8')).save(out, quality=88, method=6)
import sys
if 'tall' in sys.argv: render(900, 1500, .262, .62, 'public/showroom-tall.webp')
else: render(1920, 1080, .352, 1., 'public/showroom.webp')
