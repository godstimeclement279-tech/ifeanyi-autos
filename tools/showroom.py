# Renders the showroom to match the car photos: same eye height (1.5 m), overhead light panels, polished floor.
# Horizon sits at 58% of the image height; 1 m at distance d is (height / d) pixels. src/stage.js relies on both.
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
CAM, CEIL, DEPTH, SIDE, HZ = 1.5, 6.5, 15., 12.6, .58
ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def room(x0, y0, z0, dx, dy):
    big = 1e6
    tw = DEPTH - z0; tc = np.where(dy > 1e-6, (CEIL - y0) / np.maximum(dy, 1e-6), big)
    ts = np.where(np.abs(dx) > 1e-6, (np.sign(dx) * SIDE - x0) / np.where(np.abs(dx) > 1e-6, dx, 1), big)
    t = np.minimum(np.minimum(tw, tc), ts); x, y, z = x0 + dx * t, np.clip(y0 + dy * t, -1, 9), z0 + t
    wall, ceil, side = t == tw, (t == tc) & (t < tw), (t == ts) & (t < tw) & (t < tc)
    top = np.exp(-(CEIL - y) / 2.2)
    # back wall: large panels, washed from above, a thin light line at the floor
    L = .085 + .20 * top
    for c in np.arange(-10.5, 10.6, 3): L = L + .13 * np.exp(-((x - c) / (.45 + (CEIL - y) * .33)) ** 2) * np.exp(-(CEIL - y) / 3.2)
    j = np.abs(x % 3 - 1.5); L = L * (1 - .45 * np.exp(-((1.5 - j) / .02) ** 2)) * (1 - .3 * np.exp(-((y - 3.4) / .015) ** 2))
    L = L + 1.1 * np.exp(-((y - .10) / .035) ** 2) + .16 * np.exp(-np.abs(y - .10) / .5)
    S = .07 + .15 * top; fin = np.abs(z % 2.4 - 1.2)
    S = S + 1.6 * (1 - ss(fin, .03, .06)) * ss(y, .4, .5) * (1 - ss(y, 5.6, 5.7)) + .12 * np.exp(-(fin / .4) ** 2)
    C = np.full_like(x, .05)
    for zz in (3.2, 4.9, 6.6, 8.3, 10.0, 11.7, 13.4):
        a = np.abs(z - zz); seg = np.abs((x + 2.2) % 4.4 - 2.2)
        C = C + 2.6 * (1 - ss(a, .13, .18)) * (1 - ss(seg, 1.85, 1.9)) + .13 * np.exp(-(a / .5) ** 2)
    return np.where(ceil, C, np.where(side, S, L))
def render(W, H, out, k=2):
    w, h = W * k, H * k; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); u = (xx + .5 - w / 2) / h; v = (HZ - (yy + .5) / h)
    I = room(0., CAM, 0., u, v)
    I = G(I, h * .0016)                                   # the wall sits behind the focus of the lens
    d = np.where(v < -1e-4, -CAM / np.minimum(v, -1e-4), 1e6); fx, fz = u * d, d; hit = (v < 0) & (d < DEPTH) & (np.abs(fx) < SIDE)
    r = np.minimum(room(fx, 0 * fx, np.where(hit, d, 0), u, -v), 1.7)
    far = np.clip(d / DEPTH, 0, 1); near = 1 - ss(d, 3, 10)
    soft = G(r, (h * .010, h * .003)) * (1 - near) + G(r, (h * .028, h * .010)) * near
    pool = .10 + .16 * np.exp(-((d - 8.5) / 4) ** 2) * np.exp(-(fx / 11) ** 2)
    rng = np.random.default_rng(3); n = G(rng.random((h, w)), h * .02); n = (n - n.mean()) / n.std()
    tile = np.minimum(np.abs((fx + .75) % 1.5 - .75), np.abs((fz + .75) % 1.5 - .75) * 1.0); line = np.exp(-((.75 - np.maximum(np.abs((fx) % 1.5 - .75), np.abs(fz % 1.5 - .75))) / .012) ** 2) * ss(d, 1, 3)
    F = (soft * (.16 + .36 * far ** 1.5) + pool * (1 + .05 * n)) * (1 - .28 * line)
    I = np.where(hit, F, I)
    hot = np.clip(I - .8, 0, 2); I = I + G(hot, h * .010) * .8 + G(hot, h * .045) * 1.2
    I = 1 - np.exp(-I * 1.3); I = I.reshape(H, k, W, k).mean((1, 3)) ** .95
    X = (np.arange(W) / W - .5)[None]; I = I * (1 - .55 * np.abs(X * 2) ** 3) + rng.normal(0, .006, (H, W))
    Image.fromarray((np.stack([I * .99, I * .995, I * 1.025], -1).clip(0, 1) * 255).astype('uint8')).save(out, quality=86, method=6)
if __name__ == '__main__': render(2400, 1000, 'public/showroom.webp')
