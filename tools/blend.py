# Re-lights each front cut-out for the showroom and measures its outline so src/stage.js can build a 3D shape from it.
# Reads public/cars/<id>-front.webp, writes <id>-show.webp, <id>-side.webp and src/shapes.json. Run from the repo root.
import numpy as np, json
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter as G, binary_opening, binary_erosion
C = 'public/cars/'
# base: windscreen foot, bonnet front edge (share of height); glass polygon on a 700x620 grid; kind of body
B = {
 'univ': (.25, .50, [(190,18),(500,18),(572,162),(116,158)], 'fast'), 'x9': (.27, .47, [(172,10),(538,10),(618,168),(82,168)], 'van'),
 'gwagon': (.27, .40, [(150,55),(550,55),(590,165),(110,165)], 'box'), 'gold': (.30, .39, [(140,37),(560,37),(635,185),(65,185)], 'suv'),
 'blue': (.285, .39, [(140,37),(560,37),(635,175),(65,175)], 'suv'), 'uniz': (.23, .51, [(205,16),(480,16),(552,142),(138,146)], 'suv'),
 'hiphi': (.22, .43, [(200,12),(470,12),(540,132),(126,136)], 'suv'), 'jetour': (.29, .50, [(170,30),(528,30),(580,170),(100,172)], 'suv'),
 'x9b': (.30, .45, [(150,40),(560,40),(620,185),(75,185)], 'van'),
}
PAINT = {'univ':(66,72,88),'univred':(170,8,14),'univblue':(12,40,176),'univgreen':(10,92,44),'x9':(172,172,166),'x9blue':(22,52,128),'x9b':(24,26,31),
 'gwagon':(38,41,47),'gold':(236,234,226),'goldwine':(236,234,226),'goldemerald':(236,234,226),'blue':(14,46,104),'bluered':(108,8,16),
 'uniz':(226,228,232),'unizred':(178,10,12),'unizblack':(34,35,40),'hiphi':(120,108,158),'hiphigreen':(10,104,76),'hiphisilver':(176,177,184),'jetour':(32,37,48)}
# headlamps: x of each as share of width, y as share of height, colour (1 white, 2 amber)
LAMPS = {'univ':([.09,.91],.52,1),'x9':([.09,.91],.50,1),'x9b':([.12,.88],.48,1),'gwagon':([.16,.84],.55,1),'gold':([.11,.88],.47,1),'blue':([.13,.88],.46,1),'uniz':([.08,.92],.54,1),'hiphi':([.09,.91],.46,1),'jetour':([.13,.87],.45,2)}
ROOF = {'gold':(188,160,98),'goldwine':(120,10,20),'goldemerald':(10,96,54)}
base = lambda i: next(b for b in sorted(B, key=len, reverse=True) if i.startswith(b))
ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def grade(i):
    yb, yh, glass, kind = B[base(i)]; im = Image.open(f'{C}{i}-front.webp').convert('RGBA'); W = 1240; im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
    A = np.asarray(im, float) / 255; H = im.height; rgb, a = A[..., :3].copy(), A[..., 3]
    y = np.linspace(0, 1, H)[:, None]
    g = Image.new('L', im.size, 0); ImageDraw.Draw(g).polygon([(x * W / 700, q * H / 620) for x, q in glass], fill=255); g = np.asarray(g.filter(ImageFilter.GaussianBlur(4)), float) / 255
    # take the outdoor colours out of glass and dark panels, leave paint and lamps alone
    L = rgb @ [.3, .59, .11]; mx, mn = rgb.max(2), rgb.min(2); sat = (mx - mn) / np.maximum(mx, .05)
    if base(i) == 'jetour':
        k = (1 - ss(sat * mx, .45, .65)) * .85; rgb = rgb * (1 - k[..., None]) + (L[..., None] * [.93, .97, 1.05]) * k[..., None]; L2 = rgb @ [.3, .59, .11]; f = np.where(L2 > .25, .25 + (L2 - .25) * .45, L2) / np.maximum(L2, .02); rgb = rgb * (1 - (1 - f) * (1 - ss(sat * mx, .45, .65)))[..., None]
    see = {'gold': .55, 'blue': .8, 'x9': .85, 'univ': .95, 'uniz': .8, 'gwagon': .9, 'x9b': .8, 'hiphi': .30, 'jetour': .34}[base(i)]
    L = rgb @ [.3, .59, .11]; dg = (rgb * .35 + L[..., None] * [.62, .65, .69]) * see
    rgb = rgb * (1 - g[..., None]) + dg * g[..., None]
    # two soft ceiling-panel reflections across the glass
    t = np.clip((y - .02) / max(yb - .02, .01), 0, 1); u = np.linspace(-1, 1, W)[None]
    for c, w, s in ((.30, .035, .16), (.52, .05, .10)): rgb = rgb + (np.exp(-((t - c - .05 * u ** 2) / w) ** 2) * (np.abs(u) < .75) * g * s)[..., None]
    # showroom light: glossy tops, only a gentle fall towards the floor
    fall = 1.10 - .05 * ss(y, .3, .6) - .20 * ss(y, .70, 1.0); rgb = rgb * fall[..., None]
    if base(i) == 'jetour': rgb = np.where((sat * mx > .5)[..., None], rgb, np.clip(rgb - .10, 0, 1) * .80)
    # set black and white points per car so the paint uses the full range, then deepen the contrast
    m = a > .9; L = rgb @ [.3, .59, .11]; lo, hi = np.percentile(L[m], [2, 98.5]); rgb = np.clip((rgb - lo * .85) / max(hi - lo * .85, .35) * .97, 0, 1.2)
    rgb = np.clip(rgb, 0, 1); rgb = rgb * .45 + (rgb * rgb * (3 - 2 * rgb)) * .55
    if base(i) == 'jetour': rgb = np.where((sat * mx > .5)[..., None], rgb, rgb ** 1.35 * .62)
    # richer paint, strongest where colour is present but not already full
    L = rgb @ [.3, .59, .11]; mx, mn = rgb.max(2), rgb.min(2); sat = (mx - mn) / np.maximum(mx, .08)
    rgb = L[..., None] + (rgb - L[..., None]) * (1 + (.15 if i in ('univ', 'gwagon', 'jetour') else .85 if i in B else .28) * ss(sat, .05, .28) * (1 - .55 * ss(sat, .6, .95)))[..., None]
    # crisp edges: fine sharpening plus local contrast, kept inside the outline
    for sg, k in ((1.1, .75), (9, .22)):
        w = G(a, sg)[..., None] + 1e-4; rgb = rgb + (rgb - G(rgb * a[..., None], (sg, sg, 0)) / w) * k * (a > .5)[..., None]
    rgb = np.clip(rgb, 0, 1)
    # wet-paint glow around the brightest highlights
    hot = np.clip(rgb - .72, 0, 1) * a[..., None]; rgb = 1 - (1 - rgb) * (1 - np.clip(G(hot, (7, 7, 0)) * .9 + G(hot, (26, 26, 0)) * .8, 0, 1)); rgb = rgb * .985 + .006
    # trim one pixel of old background, then a thin ceiling rim on upper edges
    a = np.clip((G(a, 1.0) - .5) / .42, 0, 1); e = G(a, 5); up = np.clip(np.roll(e, -6, 0) - np.roll(e, 6, 0), 0, 1) * a
    rgb = rgb + (up * .34 * (1 - y))[..., None]
    out = Image.fromarray((np.dstack([rgb, a]).clip(0, 1) * 255).astype('uint8')); out.save(f'{C}{i}-show.webp', quality=88, method=6); return out
def photo(f):
    """Same glossy finish for a real side or rear photo: levels, contrast, richer paint, sharpening."""
    im = Image.open(f'{C}{f}.webp').convert('RGBA'); A = np.asarray(im, float) / 255; rgb, a = A[..., :3].copy(), A[..., 3]; m = a > .9
    L = rgb @ [.3, .59, .11]; lo, hi = np.percentile(L[m], [2, 98.5]); rgb = np.clip((rgb - lo * .85) / max(hi - lo * .85, .35) * .97, 0, 1); rgb = rgb * .45 + rgb * rgb * (3 - 2 * rgb) * .55
    L = rgb @ [.3, .59, .11]; mx, mn = rgb.max(2), rgb.min(2); sat = (mx - mn) / np.maximum(mx, .08); own = f.split('-')[0] in B
    rgb = L[..., None] + (rgb - L[..., None]) * (1 + (-.25 if f == 'univ-corner' else .7 if own else .25) * ss(sat, .05, .28))[..., None]
    w = G(a, 1.1)[..., None] + 1e-4; rgb = np.clip(rgb + (rgb - G(rgb * a[..., None], (1.1, 1.1, 0)) / w) * .7 * (a > .5)[..., None], 0, 1)
    Image.fromarray((np.dstack([rgb, a]).clip(0, 1) * 255).astype('uint8')).save(f'{C}{f}-show.webp', quality=88, method=6)
def outline(im):
    a = np.asarray(im)[..., 3] > 128; H, W = a.shape; b = binary_opening(a, np.ones((1, int(W * .30)))); L, R = [], []
    for r in np.linspace(0, H - 1, 40).round().astype(int):
        x = np.where(b[r])[0]; x = x if len(x) else np.where(a[r])[0]; L.append(round(float(x.min() / W), 4) if len(x) else .3); R.append(round(float(x.max() / W), 4) if len(x) else .7)
    from scipy.ndimage import median_filter as M
    return M(L, 5).tolist(), M(R, 5).tolist()
# real flanks: wheel columns in the 3/4 photo (front fender top, front tyre foot, rear tyre foot, rear fender top)
FLANK = {'gold': [(901,296),(901,802),(1407,674),(1407,247)], 'univ': [(990,375),(1000,866),(1442,582),(1456,241)]}
TOPV = {'gold': .36, 'univ': .37}
def real_side(i):
    b = base(i); im = Image.open(f'{C}{i}-corner-show.webp').convert('RGBA'); S = 2; W, H = 1024 * S, 420 * S; ux = W / 2.35
    dst = [(.43 * ux, TOPV[b] * H), (.43 * ux, H), (1.86 * ux, H), (1.86 * ux, TOPV[b] * H)]; M, v = [], []
    for (x, y), (X, Y) in zip(dst, FLANK[b]): M += [[x, y, 1, 0, 0, 0, -X * x, -X * y], [0, 0, 0, x, y, 1, -Y * x, -Y * y]]; v += [X, Y]
    out = im.transform((W, H), Image.PERSPECTIVE, np.linalg.solve(np.array(M, float), np.array(v, float)).tolist(), Image.BICUBIC).resize((1024, 420), Image.LANCZOS)
    out.save(f'{C}{i}-side.webp', quality=86, method=6)
def zeekr_side(i):
    """The blue and dark red Zeekr are the same model as the gold one: same flank, repainted, black upper half."""
    im = Image.open(f'{C}gold-side.webp').convert('RGBA'); A = np.asarray(im, float) / 255; rgb, a = A[..., :3], A[..., 3]; H, W = a.shape; yy, xx = np.mgrid[0:H, 0:W]
    L = rgb @ [.3, .59, .11]; mx, mn = rgb.max(2), rgb.min(2); sat = (mx - mn) / np.maximum(mx, .08); low = ss(yy / H, .33, .37)
    p = np.array(PAINT[i]) / 255; f = ss(L, .30, .62); body = L[..., None] ** 1.6 * p * 1.25 + (ss(L, .9, 1.0) * .22)[..., None]
    black = L[..., None] ** 2 * [.20, .21, .24]; paint = body * low[..., None] + black * (1 - low[..., None]); gold = ss(sat, .22, .38) * ss(L, .2, .35)
    out = rgb * (1 - f[..., None]) + paint * f[..., None]; out = out * (1 - gold[..., None]) + black * gold[..., None]
    for z in (.43, 1.86):
        w = 1 - ss(np.hypot((xx / W * 2.35 - z), (yy / H - .77) * .79), .165, .18); out = out * (1 - w[..., None]) + (L[..., None] * [.50, .51, .54]) * w[..., None]
    Image.fromarray((np.dstack([out, a]).clip(0, 1) * 255).astype('uint8')).save(f'{C}{i}-side.webp', quality=86, method=6)
def side(i, asp):
    """Flat drawing of the car's flank: 2.35 units long, same height share as the photo."""
    yb, yh, _, kind = B[base(i)]; S = 2; W, H = 1024 * S, 420 * S; p = np.array(PAINT[i], float); ux = W / 2.35; uy = H / asp
    q = lambda z, yy: (z * ux, yy * H); dark = tuple((p * .28).astype(int)); im = Image.new('RGBA', (W, H)); y = np.linspace(0, 1, H)[:, None]
    belt = yb + .03; sh = .62 + .55 * np.exp(-((y - belt - .03) / .035) ** 2) - .10 * ss(y, .45, .62) + .16 * np.exp(-((y - .60) / .05) ** 2) - .30 * ss(y, .70, .95)
    body = np.clip(p[None, None] * sh[..., None], 0, 255).repeat(W, 1); arr = np.dstack([body, np.full((H, W), 255.)]).astype('uint8'); im = Image.fromarray(arr, 'RGBA'); d = ImageDraw.Draw(im)
    roof = {'fast': [(.62, belt), (1.0, .05), (1.35, .02), (1.75, .10), (2.12, belt)], 'van': [(.42, belt), (.85, .05), (1.2, .02), (2.2, .05), (2.28, belt)], 'box': [(.66, belt), (.78, .08), (.82, .06), (2.2, .06), (2.22, belt)], 'suv': [(.60, belt), (.98, .05), (1.3, .02), (2.05, .06), (2.24, belt)]}[kind]
    d.polygon([q(*v) for v in roof], fill=(15, 17, 20, 255))
    for k in range(10): d.line([q(.7 + k * .012, belt - .01), q(1.05 + k * .012, .06)], fill=(46, 50, 56, 255), width=2 * S)
    for z in (1.30, 1.84): d.line([q(z, .03), q(z + .02, belt)], fill=(5, 5, 6, 255), width=9 * S)
    top = [v for v in roof[1:-1]]; d.line([q(z, yy - .015) for z, yy in roof], fill=ROOF.get(i, tuple((p * .8).astype(int))), width=(16 if i in ROOF else 9) * S, joint='curve'); d.line([q(roof[0][0], belt), q(roof[-1][0], belt)], fill=(150, 152, 156, 255), width=2 * S)
    for z in (.74, 1.30, 1.86): d.line([q(z, belt), q(z, .86)], fill=dark, width=3 * S)
    for z in (1.18, 1.74): d.rounded_rectangle([*q(z - .09, belt + .075), *q(z, belt + .10)], 4 * S, fill=tuple(np.clip(p * 1.15 + 20, 0, 255).astype(int)))
    r = .19; ry = r / asp; cy = 1 - ry * .98
    d.rectangle([*q(0, .88), *q(2.35, 1)], fill=(12, 12, 13, 255)); al = im.getchannel('A'); da = ImageDraw.Draw(al)
    da.rectangle([*q(0, .925), *q(2.35, 1.01)], fill=0); da.polygon([q(roof[-1][0], belt), q(2.35, belt + .05), q(2.4, 0), q(roof[-2][0], -.01), q(*roof[-2])], fill=0)
    for z in (.43, 1.86):
        for rr, col in ((r * 1.16, (6, 6, 7, 255)), (r, (22, 22, 24, 255)), (r * .72, (150, 153, 160, 255)), (r * .62, (20, 21, 24, 255))):
            bx = [(z - rr) * ux, (cy - rr / asp) * H, (z + rr) * ux, (cy + rr / asp) * H]; d.ellipse(bx, fill=col); da.ellipse(bx, fill=255) if rr <= r else None
        for t in np.arange(0, 6.28, 6.283 / 10): d.line([q(z, cy), (z * ux + np.cos(t) * r * .68 * ux, cy * H + np.sin(t) * r * .68 / asp * H)], fill=(165, 168, 176, 255), width=7 * S)
        d.ellipse([(z - .03) * ux, (cy - .03 / asp) * H, (z + .03) * ux, (cy + .03 / asp) * H], fill=(70, 72, 76, 255))
    im.putalpha(al); im = im.resize((1024, 420), Image.LANCZOS); im.save(f'{C}{i}-side.webp', quality=82, method=6)
if __name__ == '__main__':
    from concurrent.futures import ThreadPoolExecutor
    def one(i):
        im = grade(i); asp = im.height / im.width; l, r = outline(im); real = base(i) in FLANK or base(i) == 'blue'; real_side(i) if base(i) in FLANK else None if real else side(i, asp); yb, yh, _, k = B[base(i)]; return i, dict(asp=round(asp, 4), foot=yb, nose=yh, l=l, r=r, lamps=LAMPS[base(i)], real=real)
    with ThreadPoolExecutor(4) as ex: list(ex.map(photo, ['gold-corner', 'goldwine-corner', 'goldemerald-corner', 'univ-corner', 'univred-corner', 'univblue-corner', 'univgreen-corner', 'uniz-rear']))
    with ThreadPoolExecutor(4) as ex: res = dict(ex.map(one, PAINT))
    zeekr_side('blue'); zeekr_side('bluered')
    json.dump(res, open('src/shapes.json', 'w'), separators=(',', ':'))
