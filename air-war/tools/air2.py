"""B-21X والدرونات: مجسمات أصلية مبنية بالمعادلات، بنفس صيغة conv.py. تطلع في public/jets."""
import base64, json, os
import numpy as np
from PIL import Image, ImageDraw
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'jets') + os.sep
G = []
def put(r, t, P, N, UV, F, c=None): G.append((r, t, np.asarray(P, float), np.asarray(N, float), np.asarray(UV, float), np.asarray(F, int), c))
def flat(tris): P = np.array(tris, float).reshape(-1, 3); n = np.cross(P[1::3] - P[::3], P[2::3] - P[::3]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; return P, np.repeat(n, 3, 0), np.arange(len(P)).reshape(-1, 3)
quad = lambda a, b, c, d: [a, b, c, a, c, d]
def sheet(P, inv=0, wrap=0): # شبكة نقاط -> سطح أملس
    h, w = P.shape[:2]; i = np.arange(h * w).reshape(h, w); q = [i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]]; F = np.concatenate([np.stack(k, -1).reshape(-1, 3) for k in ((q[0], q[1], q[2]), (q[0], q[2], q[3]))]); F = F[:, ::-1] if inv else F
    V = P.reshape(-1, 3); f = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); n = np.zeros_like(V)
    for k in range(3): np.add.at(n, F[:, k], f)
    n = n.reshape(h, w, 3)
    if wrap: s = n[:, 0] + n[:, -1]; n[:, 0] = n[:, -1] = s
    n = n.reshape(-1, 3); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; return V, n, F
def tube(S, k=28, p=2.0): # S: [z, نصف العرض, نصف الارتفاع, y]
    S = np.array(S, float); z = np.linspace(0, 1, 46); u = np.linspace(0, 1, len(S)); from_ = lambda j: np.interp(z, u, S[:, j]); Z, W, H, Yc = (from_(j) for j in range(4))
    for _ in range(3): W[1:-1] = (W[:-2] + 2 * W[1:-1] + W[2:]) / 4; H[1:-1] = (H[:-2] + 2 * H[1:-1] + H[2:]) / 4; Yc[1:-1] = (Yc[:-2] + 2 * Yc[1:-1] + Yc[2:]) / 4
    a = np.linspace(-np.pi / 2, 1.5 * np.pi, k + 1); c = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** (2 / p); s = np.sign(np.sin(a)) * np.abs(np.sin(a)) ** (2 / p)
    return np.stack([W[:, None] * c, Yc[:, None] + H[:, None] * s, np.broadcast_to(Z[:, None], (len(z), k + 1))], -1)
def wing(A, B, th, up=(0, 1, 0), n=16, m=9): # A,B: [x,y,z المقدمة, الوتر]
    A, B, up = np.array(A, float), np.array(B, float), np.array(up, float); s = (1 - np.cos(np.linspace(0, np.pi, n))) / 2; f = th * 5 * (.2969 * np.sqrt(s) - .126 * s - .3516 * s ** 2 + .2843 * s ** 3 - .1036 * s ** 4); S = np.r_[s[::-1], s[1:]]; Fy = np.r_[f[::-1], -f[1:] * .7]; out = []
    for t in np.linspace(0, 1, m): L = A + (B - A) * t; out.append(np.stack([L[0] + up[0] * Fy * L[3], L[1] + up[1] * Fy * L[3], L[2] + S * L[3]], -1))
    return np.array(out)
def solid(P, uv, t, inv=0, wrap=0, r='body', c=None):
    V, n, F = sheet(P, inv, wrap); put(r, t, V, n, uv(V, n) if t else np.zeros((len(V), 2)), F, c)
def cap(P, t, uv, c=None): T = []; m = P.mean(0); [T.extend([m, P[i], P[i + 1]]) for i in range(len(P) - 1)]; V, n, F = flat(T); put('body', t, V, n, uv(V, n) if t else np.zeros((len(V), 2)), F, c)
def cyl(c, r, l, ax, n=18, r2=None):
    a = np.linspace(0, 2 * np.pi, n + 1); u = {'x': (1, 2), 'y': (0, 2), 'z': (0, 1)}[ax]; k = 'xyz'.index(ax); out = []; r2 = r if r2 is None else r2
    def pt(t, s, rr=1): p = np.array(c, float); R = (r if s < 0 else r2) * rr; p[u[0]] += np.cos(t) * R; p[u[1]] += np.sin(t) * R; p[k] += s * l / 2; return p
    for i in range(n): out += quad(pt(a[i], -1), pt(a[i], 1), pt(a[i + 1], 1), pt(a[i + 1], -1)) + [pt(a[i], 1), pt(0, 1, 0), pt(a[i + 1], 1), pt(a[i + 1], -1), pt(0, -1, 0), pt(a[i], -1)]
    return out
def gear(L):
    T, W = [], []
    for X, top, bot, Z, r in L:
        for o in ((-.16, .16) if r > .3 else (0,)): W += cyl([X + o, bot + r, Z], r, .18, 'x')
        T += cyl([X, (top + bot + r) / 2, Z], .07, top - bot - r, 'y', 10)
    for L2, c in ((W, [.03, .03, .032]), (T, [.5, .52, .54])): V, n, F = flat(L2); put('gear', None, V, n, np.zeros((len(V), 2)), F, c)
def plain(T, c, r='body'): V, n, F = flat(T); put(r, None, V, n, np.zeros((len(V), 2)), F, c)
def save(name):
    blob, groups = b'', []
    for r, t, P, N, UV, F, c in G:
        u0 = UV.min(0); us = float(max(1e-6, (UV - u0).max())); o = []
        for a in (np.round(P * 1500).astype('<i2'), np.round(N * 127).astype('i1'), np.round((UV - u0) / us * 65535).astype('<u2'), F.reshape(-1).astype('<u2')):
            while len(blob) % 4: blob += b'\0'
            o.append(len(blob)); blob += a.tobytes()
        g = dict(r=r, n=len(P), i=int(F.size), o=o, u0=u0.tolist(), us=us)
        if t: g['t'] = t
        if c: g['c'] = c
        groups.append(g)
    json.dump(dict(groups=groups, b=base64.b64encode(blob).decode()), open(OUT + name + '.json', 'w')); print(name, sum(len(g[5]) for g in G), 'tris'); G.clear()
def noise(im, seed, f, amp=.1):
    S = im.size[0]; R = np.random.default_rng(seed); A = np.asarray(im).astype(float); nz = np.asarray(Image.fromarray(R.integers(0, 255, (S // 8, S // 8), 'u1')).resize((S, S), Image.BICUBIC)).astype(float); Image.fromarray(np.clip(A * (1 + (nz[..., None] - 128) / 128 * amp) + R.normal(0, 2, (S, S))[..., None], 0, 255).astype('u1')).save(OUT + f, quality=88)
ip = lambda T, x: np.interp(x, [a for a, _ in T], [b for _, b in T]); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ---------------- B-21X: جناح طائر
SPAN, LE, TE = 16.0, [(0, -9), (.7, -8.35), (15.1, 4.35), (16, 5.5)], [(0, 7.6), (5.2, 3.5), (14.6, 7.3), (16, 6.1)]
def surf(x, z, top):
    a = np.abs(x); f, b = ip(LE, a), ip(TE, a); s = np.clip((z - f) / (b - f), 0, 1); e = np.minimum(s / .14, 1) ** .55; w = (.62 * np.clip(1 - a / SPAN, 0, 1) ** 1.1 + .1) * (1 if top else .55); t = w * e * np.clip((1 - s) / .62, 0, 1) ** .85 + .012 * e
    H = np.interp(z, [-9, -7.6, -5.4, -3, 1, 5, 7.6], [.05, .62, 1.25, 1.5, 1.35, .7, .12] if top else [.05, .5, .95, 1.1, 1.05, .5, .06]); W = np.interp(z, [-9, -6.5, -3, 2, 7.6], [.7, 2.2, 3.3, 3.6, 2.6]); k = np.clip(1 - a / W, 0, 1); body = H * (k * k * (3 - 2 * k)) ** (.8 if top else .62) * np.minimum(1, s / .08) ** .6
    en = (.62 if top else .12) * np.exp(-((a - 3.1) / 1.05) ** 4) * ss(-3.6, -1.2, z) * (1 - ss(2.2, 5.2, z)) * e
    y = np.maximum(t, body) + np.minimum(t, body) * .25 + en
    return y if top else -y
def grid(top, nx=50, nz=60):
    u = np.linspace(-1, 1, 2 * nx + 1); X = np.sign(u) * SPAN * np.abs(u) ** 1.35; s = (1 - np.cos(np.linspace(0, np.pi, nz))) / 2; Z = ip(LE, np.abs(X))[None] * (1 - s[:, None]) + ip(TE, np.abs(X))[None] * s[:, None]; X = np.broadcast_to(X, Z.shape); e = .02
    n = np.stack([-(surf(X + e, Z, top) - surf(X - e, Z, top)) / (2 * e), np.ones_like(X), -(surf(X, Z + e, top) - surf(X, Z - e, top)) / (2 * e)], -1); n = np.clip(n, -5, 5) * (1 if top else -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); P = np.stack([X, surf(X, Z, top), Z], -1); _, _, F = sheet(P, not top); return P.reshape(-1, 3), n.reshape(-1, 3), F
buv = lambda P, side: np.stack([(P[:, 0] / 32.6 + .5) * .5 + (0 if side else .5), 1 - (P[:, 2] + 9.3) / 17.2], -1)
for top in (1, 0): P, N, F = grid(top); put('body', 'b21_skin.jpg', P, N, buv(P, top), F)
x = np.linspace(-SPAN, SPAN, 161); z = ip(TE, np.abs(x)); t, b = surf(x, z - .001, 1), surf(x, z - .001, 0); T = []
for i in range(160): T += quad([x[i], b[i], z[i]], [x[i + 1], b[i + 1], z[i + 1]], [x[i + 1], t[i + 1], z[i + 1]], [x[i], t[i], z[i]])
plain(T, [.02, .021, .024])
Y = lambda a, zz, d=0.: [a, float(surf(np.array(a), np.array(zz), 1)) + d, zz]
T, U = [], []
for m in (1, -1): # مداخل هواء مسننة وفتحات عادم مدفونة فوق الجناح
    for a, b2, zc in ((2.2, 3.05, -2.6), (3.05, 3.9, -2.2)): q = quad(Y(m * a, zc - .1, .03), Y(m * b2, zc + .1 * 3, .03), Y(m * b2, zc + 1.0, .1), Y(m * a, zc + .7, .1)); T += q[::-1] if m > 0 else q
    q = quad(Y(m * 2.2, 3.3, .03), Y(m * 4.0, 2.7, .03), Y(m * 4.1, 3.75, .03), Y(m * 2.3, 4.9, .03)); U += q[::-1] if m > 0 else q
plain(T, [.008, .009, .011]); plain(U, [.05, .045, .042])
T = [] # زجاج القمرة: أربع نوافذ تلتف على الأنف
for a0, a1, z0, z1, z2, z3 in ((.06, .72, -7.05, -6.92, -6.1, -6.2), (.8, 1.35, -6.88, -6.5, -5.75, -6.02)):
    for m in (1, -1):
        for i in range(6):
            for j in range(4):
                g = lambda u, v: Y(m * (a0 + (a1 - a0) * u), (z0 + (z1 - z0) * u) * (1 - v) + (z3 + (z2 - z3) * u) * v, .025); q = quad(g(i / 6, j / 4), g((i + 1) / 6, j / 4), g((i + 1) / 6, (j + 1) / 4), g(i / 6, (j + 1) / 4)); T += q[::-1] if m > 0 else q
plain(T, [.012, .016, .022]); gear([(0, -.6, -2.9, -5.6, .42), (2.6, -.6, -2.9, 1.3, .52), (-2.6, -.6, -2.9, 1.3, .52)]); save('b21')
S = 2048; R = np.random.default_rng(3); im = Image.new('RGB', (S, S), (70, 74, 79)); d = ImageDraw.Draw(im, 'RGBA')
for top in (1, 0):
    X = lambda x, z: (((x / 32.6 + .5) * .5 + (0 if top else .5)) * S, (z + 9.3) / 17.2 * S)
    for m in (1, -1):
        le = [(m * a, b) for a, b in LE]; te = [(m * a, b) for a, b in TE]; d.polygon([X(*p) for p in le] + [X(p[0] * .97, p[1] + .7) for p in le[::-1]], fill=(48, 51, 56, 255)); d.polygon([X(*p) for p in te] + [X(p[0], p[1] - .55) for p in te[::-1]], fill=(52, 55, 60, 255))
        for _ in range(60): a, b = R.uniform(.3, 14), R.uniform(-7, 6.5); w, h = R.uniform(.5, 2), R.uniform(.5, 1.8); g = int(R.integers(-7, 9)); d.polygon([X(m * a, b), X(m * (a + w), b + w * .88), X(m * (a + w), b + w * .88 + h), X(m * a, b + h)], fill=(70 + g, 74 + g, 79 + g, 120), outline=(40, 43, 47, 170))
        for k in range(7): d.line([X(0, -6.5 + k * 1.9), X(m * 14.5, -6.5 + k * 1.9 + 14.5 * .88)], fill=(38, 41, 45, 190), width=2)
        for a, b, e in ((6.2, 3.4, 8.6), (8.9, 4.4, 11.6), (11.9, 5.5, 14.2)): p = [X(m * a, ip(TE, a)), X(m * a, ip(TE, a) - 1.5), X(m * e, ip(TE, e) - 1.4), X(m * e, ip(TE, e))]; d.line(p, fill=(28, 30, 34, 255), width=4)
        if top: d.polygon([X(m * 2.1, 2.6), X(m * 4.2, 2.1), X(m * 4.8, 4.4), X(m * 2, 6)], fill=(58, 55, 53, 150))
        else: d.polygon([X(m * .06, -4), X(m * 1.5, -3.7), X(m * 1.5, 3.2), X(m * .06, 3.5)], outline=(26, 28, 31, 255), fill=(64, 67, 72, 255), width=4)
    for _ in range(3000): a, b = R.uniform(-15.5, 15.5), R.uniform(-8.5, 7); u, v = X(a, b); d.ellipse([u, v, u + 1.6, v + 1.6], fill=(44, 47, 51, 120))
noise(im, 4, 'b21_skin.jpg', .07)

# ---------------- درون انتحاري: دلتا بمحرك نفاث صغير
duv = lambda P, n: np.stack([(P[:, 0] / 5.4 + .5) * .5 + np.where(n[:, 1] >= -.05, 0, .5), 1 - (P[:, 2] + 3.2) / 6.2], -1); t = 'uavk_skin.jpg'
B = tube([[-3.0, .02, .02, 0], [-2.75, .2, .2, 0], [-2.2, .34, .34, 0], [-1.2, .4, .42, .02], [.6, .4, .44, .04], [1.8, .34, .36, .06], [2.35, .27, .27, .08]]); solid(B, duv, t, 1, 1)
for m in (1, -1):
    solid(wing([0, -.02, -1.75, 4.0], [m * 2.35, -.02, 1.15, 1.25], .1), duv, t, m < 0); cap(wing([0, -.02, -1.75, 4.0], [m * 2.35, -.02, 1.15, 1.25], .1)[-1], t, duv)
    for y in (.62, -.42): solid(wing([m * 2.36, 0, 1.12, 1.2], [m * 2.36, y, 1.6, .7], .07, (1, 0, 0)), duv, t, y < 0)
solid(tube([[-.5, .12, .1, .5], [-.35, .2, .17, .54], [.6, .24, .2, .54], [2.2, .22, .2, .5], [2.62, .17, .16, .48]], 20), duv, t, 1, 1)
plain(cyl([0, .5, -.5], .125, .04, 'z') + cyl([0, .48, 2.63], .165, .04, 'z') + cyl([0, .08, 2.36], .2, .04, 'z'), [.015, .015, .016]); plain(cyl([0, -.02, -2.92], .11, .12, 'z', 16, .15), [.02, .03, .05]); save('uavk')
S = 1024; R = np.random.default_rng(8); im = Image.new('RGB', (S, S), (150, 150, 142)); d = ImageDraw.Draw(im, 'RGBA')
for s in (0, .5):
    X = lambda x, z: (((x / 5.4 + .5) * .5 + s) * S, (z + 3.2) / 6.2 * S)
    for _ in range(26): a, b = R.uniform(-2.4, 2.4), R.uniform(-2.5, 2.4); w = R.uniform(.2, .8); g = int(R.integers(-12, 10)); d.ellipse([*X(a, b), *X(a + w, b + w)], fill=(150 + g, 150 + g, 142 + g, 90))
    for m in (1, -1):
        d.line([X(m * .45, -1.1), X(m * 2.3, 1.2)], fill=(60, 60, 56, 200), width=3); d.line([X(m * .6, 1.75), X(m * 2.2, 1.95)], fill=(30, 30, 28, 255), width=4)
        for a in (1.0, 1.6): d.line([X(m * a, a * 1.25 - 1.6), X(m * a, 2.2)], fill=(80, 80, 75, 190), width=2)
    for b in (-2.2, -1.2, .3, 1.7): d.line([X(-.5, b), X(.5, b)], fill=(70, 70, 66, 220), width=3)
    d.rectangle([*X(-.45, -1.95), *X(.45, -1.75)], fill=(150, 46, 26, 255)); d.rectangle([*X(-.4, 1.9), *X(.4, 2.7)], fill=(70, 66, 60, 150))
noise(im, 5, 'uavk_skin.jpg', .12)

# ---------------- درون مسلّح طويل البقاء
duv = lambda P, n: np.stack([(P[:, 0] / 18.6 + .5) * .5 + np.where(n[:, 1] >= -.05, 0, .5), 1 - (P[:, 2] + 5.5) / 10.6], -1); t = 'uavm_skin.jpg'
solid(tube([[-5.2, .05, .06, .1], [-4.9, .42, .44, .16], [-4.2, .58, .68, .22], [-3.2, .56, .66, .2], [-1.6, .46, .5, .06], [1.2, .46, .5, .02], [3.2, .44, .48, .08], [4.2, .34, .36, .12]], 30, 2.2), duv, t, 1, 1)
for m in (1, -1):
    W = wing([m * .2, .1, -.75, 1.75], [m * 9.0, .42, .15, .72], .15, n=18, m=14); solid(W, duv, t, m < 0); cap(W[-1], t, duv)
    solid(wing([m * .2, .2, 2.75, 1.35], [m * 2.75, 1.75, 3.55, .75], .1, (-m * .52, .85, 0)), duv, t, m < 0)
solid(wing([0, -.2, 2.9, 1.1], [0, -1.15, 3.35, .7], .1, (1, 0, 0)), duv, t, 1); solid(tube([[.9, .1, .08, .55], [1.3, .24, .16, .6], [2.6, .24, .16, .54], [3.4, .08, .06, .44]], 18), duv, t, 1, 1)
plain(cyl([0, .57, .98], .12, .05, 'z'), [.015, .015, .016])
a, b = np.meshgrid(np.linspace(0, 2 * np.pi, 21), np.linspace(0, np.pi, 13)); solid(np.stack([.3 * np.sin(b) * np.cos(a), -.66 + .3 * np.cos(b), -4.0 + .3 * np.sin(b) * np.sin(a)], -1), None, None, 0, 1, c=[.09, .095, .1]); plain(cyl([0, -.7, -4.27], .13, .08, 'z', 16), [.02, .05, .09])
T = []
for x0 in (1.7, 2.9):
    for m in (1, -1): T += cyl([x0 * m, -.05, .1], .05, .34, 'y', 8)
plain(T, [.2, .2, .21]); T = cyl([0, .12, 4.3], .16, .3, 'z', 16, .05); plain(T, [.05, .05, .055]); gear([(0, -.2, -1.75, -3.6, .26), (1.35, 0, -1.75, .9, .3), (-1.35, 0, -1.75, .9, .3)]); save('uavm')
im = Image.new('RGB', (S, S), (158, 163, 167)); d = ImageDraw.Draw(im, 'RGBA'); R = np.random.default_rng(12)
for s in (0, .5):
    X = lambda x, z: (((x / 18.6 + .5) * .5 + s) * S, (z + 5.5) / 10.6 * S)
    for _ in range(40): a, b = R.uniform(-9, 9), R.uniform(-5, 4.8); w = R.uniform(.3, 1.2); g = int(R.integers(-9, 8)); d.rectangle([*X(a, b), *X(a + w, b + w * .8)], fill=(158 + g, 163 + g, 167 + g, 110))
    for m in (1, -1):
        for k in range(8): d.line([X(m * (.9 + k), -.7 + k * .1), X(m * (.9 + k), 1 - k * .06)], fill=(92, 97, 102, 200), width=2)
        d.line([X(m * 1.2, .72), X(m * 8.6, .72)], fill=(60, 64, 68, 255), width=2)
    for b in np.arange(-4.6, 4.2, .8): d.line([X(-.6, b), X(.6, b)], fill=(96, 101, 106, 210), width=2)
noise(im, 6, 'uavm_skin.jpg', .06)
