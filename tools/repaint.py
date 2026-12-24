# Repaints existing cut-outs in new colours. Masks are in a 700x620 grid over each photo. Run from public/cars.
import numpy as np, colorsys
from PIL import Image, ImageDraw, ImageFilter
box = lambda a, b, c, d: [(a, b), (c, b), (c, d), (a, d)]
KEEP = {
 'univ-front': [[(190,18),(500,18),(572,162),(116,158)],[(5,250),(60,258),(168,350),(140,376),(20,345)],[(698,255),(640,265),(548,350),(570,374),(690,340)],box(234,448,473,545),box(68,88,122,152),box(574,88,632,148),[(62,388),(640,388),(590,540),(110,540)]],
 'univ-corner': [[(210,148),(325,22),(535,18),(512,168)],[(528,168),(562,18),(625,18),(692,105),(610,152)],[(198,350),(235,384),(342,374),(418,288),(395,284)],box(38,410,164,522),[(436,420),(452,358),(480,334),(506,342),(521,385),(521,520),(480,618),(418,605),(424,500)],[(674,206),(692,196),(700,330),(672,364),(645,352),(658,280)],[(12,345),(192,385),(222,440),(244,520),(225,530),(20,475)]],
 'uniz-front': [[(205,16),(480,16),(552,142),(138,146)],[(20,280),(132,308),(134,362),(48,358)],[(572,310),(668,268),(676,352),(590,358)],[(115,316),(592,316),(570,410),(500,525),(200,525),(130,410)],box(244,480,473,564)],
 'x9-front': [[(172,10),(538,10),(618,168),(82,168)],[(20,228),(150,272),(545,272),(682,228),(682,250),(545,296),(150,296),(18,250)],[(8,286),(142,320),(100,348),(18,338)],[(692,286),(556,320),(600,348),(686,338)],box(243,410,453,494)],
 'hiphi-front': [[(200,12),(470,12),(540,132),(126,136)],[(20,236),(130,268),(560,268),(684,232),(694,425),(622,405),(562,298),(128,298),(110,405),(14,445)],box(242,390,464,488),box(300,0,372,28)],
 'gold-front': [box(255,408,445,482),box(300,0,402,24),[(140,37),(560,37),(635,185),(65,185)]],
 'gold-corner': [box(84,390,186,462),box(326,6,372,28),[(250,32),(462,32),(438,182),(160,178)],[(484,32),(645,60),(675,165),(460,182)],box(378,335,472,600),box(638,300,694,515)],
 'blue-front': [[(140,37),(560,37),(635,175),(65,175)]],
}
# areas that are always paint, even where the sun washed the colour out
FORCE = {
 'gold-front': [[(125,6),(575,6),(640,190),(60,190)],[(60,192),(640,192),(672,240),(28,240)]],
 'gold-corner': [[(161,184),(436,187),(365,214),(362,238),(261,246),(58,232),(35,230),(84,195)],[(250,30),(280,10),(373,0),(485,2),(620,30),(660,90),(675,160),(645,60),(484,32)],[(460,32),(486,32),(462,184),(436,184)]],
}
def ss(x, a, b): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def paint(src, out, tint, gain=1., gam=1., spec=(.8, 1.), amt=.6, hue=None):
    im = Image.open(src + '.webp').convert('RGBA'); a = np.asarray(im, float) / 255; rgb = a[..., :3]; W, H = im.size
    k = Image.new('L', (W, H), 255); d = ImageDraw.Draw(k)
    for p in KEEP[src]: d.polygon([(x * W / 700, y * H / 620) for x, y in p], fill=0)
    m = np.asarray(k.filter(ImageFilter.GaussianBlur(3)), float) / 255
    L = rgb @ [.3, .59, .11]
    if hue:
        mx, mn = rgb.max(2), rgb.min(2); s = (mx - mn) / np.maximum(mx, .04)
        sm = np.asarray(Image.fromarray((np.clip(((rgb[..., 0] - rgb[..., 2]) if hue == 'gold' else (rgb[..., 2] - rgb[..., 0])) / np.maximum(mx, .04), 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(2.2)), float) / 255
        m = m * (ss(sm, .15, .27) if hue == 'gold' else ss(sm, .22, .4))
        f = Image.new('L', (W, H), 0); d = ImageDraw.Draw(f)
        for p in FORCE.get(src, []): d.polygon([(x * W / 700, y * H / 620) for x, y in p], fill=255)
        f = np.asarray(f.filter(ImageFilter.GaussianBlur(4)), float) / 255 * np.asarray(k.filter(ImageFilter.GaussianBlur(3)), float) / 255
        m = np.maximum(m, f * ss(L, .2, .42))
    else: m = m * ss(L, .05, .16)
    v = np.clip(L * gain, 0, 1.25) ** gam; sp = (ss(L, *spec) * amt)[..., None]
    n = np.clip(np.array(tint) * v[..., None], 0, 1); n = n * (1 - sp) + sp * np.array([1, .99, .98])
    a = a.copy(); a[..., :3] = rgb * (1 - m[..., None]) + n * m[..., None]
    r = Image.fromarray((a.clip(0, 1) * 255).astype('uint8')); r.save(out + '.webp', quality=86, method=5)
    r.resize((720, round(H * 720 / W)), Image.LANCZOS).save(out + '-sm.webp', quality=83, method=5); return r
V = dict(gain=1.9, gam=1.1, spec=(.62, .95), amt=.85)
JOBS = [(f'univ-{v}', f'univ{n}-{v}', t, V) for n, t in (('red', (.80, .05, .07)), ('blue', (.07, .27, .82)), ('green', (.10, .50, .30))) for v in ('front', 'corner')]
JOBS += [('uniz-front', 'unizred-front', (.80, .06, .08), dict(gam=1.5, spec=(.88, 1), amt=.4)), ('uniz-front', 'unizblack-front', (.23, .235, .26), dict(gam=1.9, spec=(.85, 1), amt=.35)),
 ('x9-front', 'x9blue-front', (.13, .27, .55), dict(gain=1.35, gam=1.3, spec=(.72, 1), amt=.6)),
 ('hiphi-front', 'hiphigreen-front', (.12, .46, .38), dict(gain=1.6, gam=1.2, spec=(.7, 1), amt=.6)), ('hiphi-front', 'hiphisilver-front', (.86, .87, .90), dict(gain=1.4, gam=1.1, spec=(.75, 1), amt=.4)),
 ('blue-front', 'bluered-front', (.72, .07, .10), dict(gain=2.3, gam=1., spec=(.7, 1), amt=.6, hue='blue'))]
for n, t in (('wine', (.62, .07, .13)), ('emerald', (.05, .42, .29))):
    for v in ('front', 'corner'): JOBS.append((f'gold-{v}', f'gold{n}-{v}', t, dict(gain=1.35, gam=1.3, spec=(.82, 1), amt=.6, hue='gold')))
if __name__ == '__main__':
    o = Image.new('RGB', (5 * 420, 4 * 370), (16, 16, 18))
    for i, (s, out, t, kw) in enumerate(JOBS):
        r = paint(s, out, t, **kw); r.thumbnail((410, 360)); o.paste(r, (i % 5 * 420, i // 5 * 370), r)
    o.save('repaint-preview.png')
