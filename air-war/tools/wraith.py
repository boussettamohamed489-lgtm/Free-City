"""X-77 Wraith: مجسم أصلي مبني بالمعادلات (جناح مندمج بلا ذيل، سطح علوي وسفلي، خطوط مضيئة) بنفس صيغة conv.py."""
import base64, json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'jets') + os.sep
SPAN, LE, TE = 8.9, [(0, -11), (.35, -10.2), (1.25, -7.2), (2.0, -4.3), (2.9, -2.6), (8.3, 4.1), (8.9, 5.5)], [(0, 7.9), (1.0, 8.9), (2.1, 8.3), (3.6, 6.6), (5.4, 7.8), (8.9, 6.1)]
ip = lambda T, x: np.interp(x, [a for a, _ in T], [b for _, b in T]); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def surf(x, z, top): # ارتفاع السطح عند نقطة
    a = np.abs(x); f, b = ip(LE, a), ip(TE, a); s = np.clip((z - f) / (b - f), 0, 1); edge = np.minimum(s / .16, 1) ** .62; wing = .42 * np.clip(1 - a / SPAN, 0, 1) ** 1.3 + .045
    t = wing * edge * np.clip((1 - s) / .55, 0, 1) ** .8 + .012 * edge
    H = np.interp(z, [-11, -9, -6.6, -4, 0, 4, 7, 9], [.02, .34, .78, 1.0, 1.02, .86, .52, .34] if top else [.02, .2, .42, .6, .72, .66, .42, .3]); W = np.interp(z, [-11, -8, -5, -1, 4, 9], [.4, .95, 1.5, 2.3, 2.6, 2.3])
    k = np.clip(1 - a / W, 0, 1); body = H * (k ** .75 if top else np.minimum(1, k * 2.1) ** .7) * np.minimum(1, np.clip((a * 0 + s) / .05, 0, 1)) ** .6
    eng = (.3 if top else .22) * np.exp(-((a - 1.2) / .62) ** 4) * ss(-3.4, 0, z) * (1 - .45 * ss(5, 9, z)) # انتفاخ المحركين
    y = np.maximum(t, body) + eng * edge
    return y if top else -y
def grid(top, nx=58, nz=74):
    u = np.linspace(-1, 1, 2 * nx + 1); X = np.sign(u) * SPAN * np.abs(u) ** 1.55; s = (1 - np.cos(np.linspace(0, np.pi, nz))) / 2; Z = ip(LE, np.abs(X))[None] * (1 - s[:, None]) + ip(TE, np.abs(X))[None] * s[:, None]; X = np.broadcast_to(X, Z.shape); Y = surf(X, Z, top); e = .015
    n = np.stack([-(surf(X + e, Z, top) - surf(X - e, Z, top)) / (2 * e), np.ones_like(X), -(surf(X, Z + e, top) - surf(X, Z - e, top)) / (2 * e)], -1); n = np.clip(n, -6, 6) * (1 if top else -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    P = np.stack([X, Y, Z], -1).reshape(-1, 3); w = Z.shape[1]; i = np.arange(Z.size).reshape(Z.shape); q = [i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]]; F = np.concatenate([np.stack([q[0], q[1], q[2]], -1).reshape(-1, 3), np.stack([q[0], q[2], q[3]], -1).reshape(-1, 3)]); F = F if top else F[:, ::-1]
    return P, n.reshape(-1, 3), F
def tuv(P, side): # أطلس: يسار من فوق، يمين من تحت
    return np.stack([(P[:, 0] / 18.4 + .5) * .5 + (0 if side else .5), 1 - (P[:, 2] + 11.3) / 20.6], -1)
G = []
def put(r, t, P, N, UV, F, c=None): G.append((r, t, np.asarray(P, float), np.asarray(N, float), np.asarray(UV, float), np.asarray(F, int), c))
def flat(tris): P = np.array(tris, float).reshape(-1, 3); n = np.cross(P[1::3] - P[::3], P[2::3] - P[::3]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; return P, np.repeat(n, 3, 0), np.arange(len(P)).reshape(-1, 3)
quad = lambda a, b, c, d: [a, b, c, a, c, d]
for top in (1, 0):
    P, N, F = grid(top); put('body', 'wraith_skin.jpg', P, N, tuv(P, top), F)
# سد الحافة الخلفية: فتحات عادم مسطحة
x = np.linspace(-SPAN, SPAN, 181); z = ip(TE, np.abs(x)); t, b = surf(x, z - .001, 1), surf(x, z - .001, 0); T = []
for i in range(180): T += quad([x[i], b[i], z[i]], [x[i + 1], b[i + 1], z[i + 1]], [x[i + 1], t[i + 1], z[i + 1]], [x[i], t[i], z[i]])
P, N, F = flat(T); put('body', None, P, N, np.zeros((len(P), 2)), F, [.02, .021, .024])
# زعنفتان مائلتان
T = []
for m in (1, -1):
    base, tip, th = np.array([2.75 * m, .28, 0]), np.array([4.7 * m, 2.35, 0]), np.array([.75 * m, -.68, 0]) * .13; A = [base + [0, 0, 3.4], base + [0, 0, 5.2], base + [0, 0, 7.1]]; B = [tip + [0, 0, 6.2], tip + [0, 0, 6.8], tip + [0, 0, 7.4]]
    for s in (1, -1):
        a = [A[0], A[1] + th * s, A[2]]; c = [B[0], B[1] + th * s * .3, B[2]]
        for k in (0, 1): q = quad(a[k], a[k + 1], c[k + 1], c[k]); T += q if s * m > 0 else q[::-1]
P, N, F = flat(T); put('body', 'wraith_skin.jpg', P, N, tuv(P, 1), F)
# مداخل هواء علوية
T = []
for m in (1, -1):
    f = lambda xx, zz, d=0: [xx * m, float(surf(np.array(xx), np.array(zz), 1)) + d, zz]; a, b2 = f(.72, -3.3, .02), f(1.78, -2.7, .02); c, d = f(1.7, -1.5, .3), f(.78, -1.9, .3); q = quad(a, b2, c, d); T += q[::-1] if m > 0 else q
    W2 = globals().setdefault('FAIR', []); W2 += quad(d, c, f(1.75, .9, .0), f(.75, .9, .0))[::-1 if m > 0 else 1]
P, N, F = flat(T); put('body', None, P[:len(P)], N, np.zeros((len(P), 2)), F, [.012, .013, .016])
P, N, F = flat(FAIR); put('body', 'wraith_skin.jpg', P, N, tuv(P, 1), F)
# قمرة: فقاعة طويلة مضلعة
nz, na = 26, 18; s = np.linspace(0, 1, nz); a = np.linspace(0, np.pi, na); zz = -8.3 + s * 4.6; prof = np.sin(np.pi * s ** .8) ** .72; hw = .56 * prof; hh = .5 * prof; yb = surf(np.zeros(nz), zz, 1) - .16
P = np.stack([np.cos(a)[None] * hw[:, None], yb[:, None] + np.sin(a)[None] ** .85 * hh[:, None], np.broadcast_to(zz[:, None], (nz, na))], -1); du = np.gradient(P, axis=0); dv = np.gradient(P, axis=1); n = np.cross(dv, du); n[0] = n[1]; n[-1] = n[-2]; n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9; n *= np.sign((n[..., 1:2]).mean()); i = np.arange(nz * na).reshape(nz, na); q = [i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]]; F = np.concatenate([np.stack(k, -1).reshape(-1, 3) for k in ((q[0], q[1], q[2]), (q[0], q[2], q[3]))]); put('glass', None, P.reshape(-1, 3), n.reshape(-1, 3), np.zeros((nz * na, 2)), F, [.1, .1, .1])
# خطوط مضيئة تمشي على السطح
def strip(L, w, top, n=40):
    L = np.array(L, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(L, axis=0).T))]; k = np.linspace(0, d[-1], n); C = np.stack([np.interp(k, d, L[:, j]) for j in (0, 1)], -1); D = np.gradient(C, axis=0); D /= np.linalg.norm(D, axis=1, keepdims=True); S = np.stack([-D[:, 1], D[:, 0]], -1) * w; out = []
    p = [np.stack([q[:, 0], surf(q[:, 0], q[:, 1], top) + (.022 if top else -.022), q[:, 1]], -1) for q in (C + S, C - S)]
    for i in range(n - 1): q = quad(p[0][i], p[0][i + 1], p[1][i + 1], p[1][i]); out += q if top else q[::-1]
    return out
T = []
for m in (1, -1):
    T += strip([(m * 1.02, -7.1), (m * 1.62, -4.2), (m * 2.45, -1.9), (m * 7.7, 4.3)], .035, 1); T += strip([(m * 2.55, .2), (m * 2.9, 3), (m * 2.45, 6.9)], .03, 1); T += strip([(m * 7.9, 4.75), (m * 8.35, 5.9)], .06, 1); T += strip([(m * 3.4, 1.6), (m * 6.4, 5.2), (m * 5.5, 7.1)], .025, 1); T += strip([(m * 1.1, -6.6), (m * 1.9, -2.6), (m * 6.9, 4.2)], .035, 0)
P, N, F = flat(T); put('glow', None, P, N, np.zeros((len(P), 2)), F, [.2, 1, 1.4])
# عجلات
T = []; W = []
def cyl(c, r, l, ax, n=18):
    a = np.linspace(0, 2 * np.pi, n + 1); u = {'x': (1, 2), 'y': (0, 2)}[ax]; k = 'xy'.index(ax); out = []
    def pt(t, s, rr=1): p = np.array(c, float); p[u[0]] += np.cos(t) * r * rr; p[u[1]] += np.sin(t) * r * rr; p[k] += s * l / 2; return p
    for i in range(n): out += quad(pt(a[i], -1), pt(a[i], 1), pt(a[i + 1], 1), pt(a[i + 1], -1)); out += [pt(a[i], 1), pt(0, 1, 0), pt(a[i + 1], 1)]; out += [pt(a[i + 1], -1), pt(0, -1, 0), pt(a[i], -1)]
    return out
for X, Z, r in ((0, -6, .3), (2.1, 1.6, .46), (-2.1, 1.6, .46)): W += cyl([X - (.16 if X == 0 else 0), -2.35 + r, Z], r, .2 if X == 0 else .34, 'x'); W += cyl([X + .16, -2.35 + r, Z], r, .2, 'x') if X == 0 else []; T += cyl([X + (0 if X == 0 else -np.sign(X) * .25), -1.25, Z], .085, 1.7, 'y', 10); T += cyl([X, -2.35 + r, Z], .1, .6, 'x', 10)
for L, c in ((W, [.03, .03, .032]), (T, [.5, .52, .54])): P, N, F = flat(L); put('gear', None, P, N, np.zeros((len(P), 2)), F, c)
# الطلاء
S = 2048; R = np.random.default_rng(7); im = Image.new('RGB', (S, S), (44, 48, 54)); d = ImageDraw.Draw(im, 'RGBA')
for top in (1, 0):
    X = lambda x, z: (((x / 18.4 + .5) * .5 + (0 if top else .5)) * S, (z + 11.3) / 20.6 * S)
    for m in (1, -1):
        le = [(m * a, b) for a, b in LE]; d.polygon([X(*p) for p in le] + [X(p[0] * .965, p[1] + .55) for p in le[::-1]], fill=(30, 33, 38, 255)); te = [(m * a, b) for a, b in TE]; d.polygon([X(*p) for p in te] + [X(p[0], p[1] - .42) for p in te[::-1]], fill=(32, 35, 40, 255))
        for _ in range(46): # ألواح متفاوتة اللون
            a, b = R.uniform(.3, 7.5), R.uniform(-7, 7); w, h = R.uniform(.3, 1.3), R.uniform(.4, 1.8); g = int(R.integers(-9, 12)); c = (44 + g, 48 + g, 54 + g + 1, 130); k = .55; d.polygon([X(m * a, b), X(m * (a + w), b + w * k), X(m * (a + w), b + w * k + h), X(m * (a + w / 2), b + h + w), X(m * a, b + h)], fill=c, outline=(16, 18, 21, 200))
        def saw(p, q, n, h=.13):
            L = [(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n + (h if i % 2 else 0)) for i in range(n + 1)]; d.line([X(m * a, b) for a, b in L], fill=(14, 15, 18, 235), width=3); d.line([(u, v + 3) for u, v in (X(m * a, b) for a, b in L)], fill=(120, 128, 138, 60), width=1)
        saw((.0, -8.9), (.8, -8.6), 6); saw((0, -3.2), (2.2, -2.6), 14); saw((0, 2.6), (3.2, 3.6), 18); saw((3.0, 1.2), (6.8, 5), 20); saw((.0, 6.2), (2.4, 6.0), 12); saw((4.2, 5.6), (7.6, 5.6), 16)
        for z0, z1, xx in ((-2.5, 2.4, .62), (-6.6, 5.8, 2.35), (0, 6.5, 4.1), (3, 6.4, 5.8)): d.line([X(m * xx, z0), X(m * xx, z1)], fill=(15, 17, 20, 220), width=3)
        if not top: d.polygon([X(m * a, b) for a, b in ((.05, -2.6), (.75, -2.3), (.75, 2.2), (.05, 2.5))], outline=(10, 11, 13, 255), fill=(38, 42, 47, 255))
    for _ in range(2600): a, b = R.uniform(-8.8, 8.8), R.uniform(-10, 8.5); u, v = X(a, b); d.ellipse([u, v, u + 1.6, v + 1.6], fill=(18, 20, 23, 150))
    u, v = X(0, -9.8); d.polygon([X(-.3, -10.2), X(.3, -10.2), X(.75, -8.95), X(-.75, -8.95)], fill=(26, 28, 32, 255))
    if top:
        for m in (1, -1): # شعار الطيف
            u, v = X(m * 5.3, 4.1); d.polygon([(u, v - 34), (u + 30, v + 18), (u + 10, v + 8), (u, v + 30), (u - 10, v + 8), (u - 30, v + 18)], outline=(92, 104, 116, 255), fill=(60, 68, 77, 255))
A = np.asarray(im).astype(float); nz = np.asarray(Image.fromarray(R.integers(0, 255, (256, 256), 'u1')).resize((S, S), Image.BICUBIC)).astype(float); fine = R.normal(0, 2.2, (S, S)); A = np.clip(A * (1 + (nz[..., None] - 128) / 128 * .1) + fine[..., None], 0, 255); Image.fromarray(A.astype('u1')).save(OUT + 'wraith_skin.jpg', quality=90)
blob, groups = b'', []
for r, t, P, N, UV, F, c in G:
    while len(blob) % 4: blob += b'\0'
    u0 = UV.min(0); us = float(max(1e-6, (UV - u0).max())); o = []
    for a in (np.round(P * 1500).astype('<i2'), np.round(N * 127).astype('i1'), np.round((UV - u0) / us * 65535).astype('<u2'), F.reshape(-1).astype('<u2')):
        while len(blob) % 4: blob += b'\0'
        o.append(len(blob)); blob += a.tobytes()
    g = dict(r=r, n=len(P), i=int(F.size), o=o, u0=u0.tolist(), us=us)
    if t: g['t'] = t
    if c: g['c'] = c
    groups.append(g)
json.dump(dict(groups=groups, b=base64.b64encode(blob).decode()), open(OUT + 'x77.json', 'w')); print(sum(len(g[5]) for g in G), 'tris')
