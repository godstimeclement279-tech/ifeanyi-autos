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
PAINT = {'univ':(74,80,88),'univred':(150,10,14),'univblue':(14,48,150),'univgreen':(16,84,48),'x9':(150,152,150),'x9blue':(26,50,104),'x9b':(20,22,25),
 'gwagon':(44,47,51),'gold':(205,203,196),'goldwine':(205,203,196),'goldemerald':(205,203,196),'blue':(18,44,76),'bluered':(84,10,16),
 'uniz':(196,198,201),'unizred':(140,12,16),'unizblack':(34,35,38),'hiphi':(104,98,114),'hiphigreen':(20,86,70),'hiphisilver':(150,151,156),'jetour':(38,42,50)}
base = lambda i: next(b for b in sorted(B, key=len, reverse=True) if i.startswith(b))
ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def grade(i):
    yb, yh, glass, kind = B[base(i)]; im = Image.open(f'{C}{i}-front.webp').convert('RGBA'); W = 1100; im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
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
    # light from above: tops bright, sides and lower body fall away
    fall = 1.07 - .10 * ss(y, .3, .6) - .36 * ss(y, .62, 1.0); rgb = rgb * fall[..., None] * [.985, .995, 1.02]
    if base(i) == 'jetour': rgb = rgb * .9 + .02 * (sat * mx > .5)[..., None]
    rgb = np.clip(rgb, 0, 1.15); rgb = rgb * (1.02 - .07 * rgb) * .985 + .008
    # trim one pixel of old background, then a thin ceiling rim on upper edges
    a = np.clip((G(a, 1.0) - .5) / .42, 0, 1); e = G(a, 5); up = np.clip(np.roll(e, -6, 0) - np.roll(e, 6, 0), 0, 1) * a
    rgb = rgb + (up * .22 * (1 - y))[..., None]
    out = Image.fromarray((np.dstack([rgb, a]).clip(0, 1) * 255).astype('uint8')); out.save(f'{C}{i}-show.webp', quality=87, method=6); return out
def outline(im):
    a = np.asarray(im)[..., 3] > 128; H, W = a.shape; b = binary_opening(a, np.ones((1, int(W * .30)))); L, R = [], []
    for r in np.linspace(0, H - 1, 40).round().astype(int):
        x = np.where(b[r])[0]; x = x if len(x) else np.where(a[r])[0]; L.append(round(float(x.min() / W), 4) if len(x) else .3); R.append(round(float(x.max() / W), 4) if len(x) else .7)
    from scipy.ndimage import median_filter as M
    return M(L, 5).tolist(), M(R, 5).tolist()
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
    top = [v for v in roof[1:-1]]; d.line([q(z, yy - .015) for z, yy in roof], fill=tuple((p * .8).astype(int)), width=9 * S, joint='curve'); d.line([q(roof[0][0], belt), q(roof[-1][0], belt)], fill=(150, 152, 156, 255), width=2 * S)
    for z in (.74, 1.30, 1.86): d.line([q(z, belt), q(z, .86)], fill=dark, width=3 * S)
    for z in (1.18, 1.74): d.rounded_rectangle([*q(z - .09, belt + .075), *q(z, belt + .10)], 4 * S, fill=tuple(np.clip(p * 1.15 + 20, 0, 255).astype(int)))
    r = .19; ry = r / asp; cy = 1 - ry * .98
    d.rectangle([*q(0, .88), *q(2.35, 1)], fill=(12, 12, 13, 255)); al = im.getchannel('A'); da = ImageDraw.Draw(al)
    da.rectangle([*q(0, .925), *q(2.35, 1.01)], fill=0); da.polygon([q(roof[-1][0], belt), q(2.35, belt + .05), q(2.4, 0), q(roof[-2][0], -.01), q(*roof[-2])], fill=0)
    for z in (.43, 1.86):
        for rr, col in ((r * 1.16, (6, 6, 7, 255)), (r, (22, 22, 24, 255)), (r * .72, (122, 125, 130, 255)), (r * .62, (40, 41, 44, 255))):
            bx = [(z - rr) * ux, (cy - rr / asp) * H, (z + rr) * ux, (cy + rr / asp) * H]; d.ellipse(bx, fill=col); da.ellipse(bx, fill=255) if rr <= r else None
        for t in np.arange(0, 6.28, 6.283 / 10): d.line([q(z, cy), (z * ux + np.cos(t) * r * .68 * ux, cy * H + np.sin(t) * r * .68 / asp * H)], fill=(138, 141, 146, 255), width=7 * S)
        d.ellipse([(z - .03) * ux, (cy - .03 / asp) * H, (z + .03) * ux, (cy + .03 / asp) * H], fill=(70, 72, 76, 255))
    im.putalpha(al); im = im.resize((1024, 420), Image.LANCZOS); im.save(f'{C}{i}-side.webp', quality=82, method=6)
if __name__ == '__main__':
    from concurrent.futures import ThreadPoolExecutor
    def one(i):
        im = grade(i); asp = im.height / im.width; l, r = outline(im); side(i, asp); yb, yh, _, k = B[base(i)]; return i, dict(asp=round(asp, 4), foot=yb, nose=yh, l=l, r=r)
    with ThreadPoolExecutor(4) as ex: res = dict(ex.map(one, PAINT))
    json.dump(res, open('src/shapes.json', 'w'), separators=(',', ':'))
