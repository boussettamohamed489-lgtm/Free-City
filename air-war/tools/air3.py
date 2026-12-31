"""قاذفة القيصر: جناح طائر مكسور بجسم عريض ومخزن عملاق. نفس أدوات air2.py"""
import os
H = os.path.dirname(os.path.abspath(__file__)); __file__ = os.path.join(H, 'air2.py'); exec(open(__file__, encoding='utf8').read().split('# ---------------- B-21X')[0])
SPAN, LE, TE = 19.4, [(0, -14), (.9, -12.9), (5.6, -4.2), (18.6, 6.9), (19.4, 8.2)], [(0, 10.6), (3.4, 8.7), (6.6, 10.4), (10.2, 7.7), (18, 10.4), (19.4, 9.0)]
def surf(x, z, top):
    a = np.abs(x); f, b = ip(LE, a), ip(TE, a); s = np.clip((z - f) / (b - f), 0, 1); e = np.minimum(s / .12, 1) ** .55; w = (.74 * np.clip(1 - a / SPAN, 0, 1) ** 1.05 + .1) * (1 if top else .6); t = w * e * np.clip((1 - s) / .64, 0, 1) ** .85 + .012 * e
    H = np.interp(z, [-14, -12.4, -9.6, -6, 0, 6, 9, 10.6], [.04, .62, 1.45, 1.85, 1.8, 1.25, .6, .1] if top else [.04, .6, 1.2, 1.5, 1.55, 1.2, .5, .05]); W = np.interp(z, [-14, -11, -6, 2, 10.6], [.8, 2.4, 4.0, 4.5, 3.2]); k = np.clip(1 - a / W, 0, 1); body = H * (k * k * (3 - 2 * k)) ** (.75 if top else .5) * np.minimum(1, s / .08) ** .6
    en = (.78 if top else .16) * np.exp(-((a - 4.2) / 1.5) ** 4) * ss(-4.6, -1.6, z) * (1 - ss(4.2, 8.2, z)) * e
    y = np.maximum(t, body) + np.minimum(t, body) * .25 + en
    return y if top else -y
def grid(top, nx=54, nz=66):
    u = np.linspace(-1, 1, 2 * nx + 1); X = np.sign(u) * SPAN * np.abs(u) ** 1.35; s = (1 - np.cos(np.linspace(0, np.pi, nz))) / 2; Z = ip(LE, np.abs(X))[None] * (1 - s[:, None]) + ip(TE, np.abs(X))[None] * s[:, None]; X = np.broadcast_to(X, Z.shape); e = .02
    n = np.stack([-(surf(X + e, Z, top) - surf(X - e, Z, top)) / (2 * e), np.ones_like(X), -(surf(X, Z + e, top) - surf(X, Z - e, top)) / (2 * e)], -1); n = np.clip(n, -5, 5) * (1 if top else -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); P = np.stack([X, surf(X, Z, top), Z], -1); _, _, F = sheet(P, not top); return P.reshape(-1, 3), n.reshape(-1, 3), F
WX, ZL, Z0 = 39.4, 25.4, -14.4; buv = lambda P, side: np.stack([(P[:, 0] / WX + .5) * .5 + (0 if side else .5), 1 - (P[:, 2] - Z0) / ZL], -1)
for top in (1, 0): P, N, F = grid(top); put('body', 'tsar_skin.jpg', P, N, buv(P, top), F)
x = np.linspace(-SPAN, SPAN, 181); z = ip(TE, np.abs(x)); t, b = surf(x, z - .001, 1), surf(x, z - .001, 0); T = []
for i in range(180): T += quad([x[i], b[i], z[i]], [x[i + 1], b[i + 1], z[i + 1]], [x[i + 1], t[i + 1], z[i + 1]], [x[i], t[i], z[i]])
plain(T, [.02, .02, .022])
Y = lambda a, zz, d=0.: [a, float(surf(np.array(a), np.array(zz), 1)) + d, zz]
T, U = [], []
for m in (1, -1):
    for a, b2, zc in ((2.9, 4.1, -3.7), (4.3, 5.5, -3.1)): # مدخلان مسننان لكل جهة
        for k in range(4): u, v = a + (b2 - a) * k / 4, a + (b2 - a) * (k + 1) / 4; o = lambda q: zc + (q - a) * .4; q = quad(Y(m * u, o(u), .03), Y(m * v, o(v), .03), Y(m * v, o(v) + 1.2, .1), Y(m * u, o(u) + 1.2, .1)); T += q[::-1] if m > 0 else q
    for a, b2, zc in ((2.9, 4.2, 5.9), (4.4, 5.7, 5.5)):
        for k in range(5): z1, z2 = zc + k * .36, zc + k * .36 + .27; q = quad(Y(m * a, z1, .03), Y(m * b2, z1 - .2, .03), Y(m * b2, z2 - .2, .03), Y(m * a, z2, .03)); U += q[::-1] if m > 0 else q
plain(T, [.006, .007, .009]); plain(U, [.06, .05, .045])
T = []
for a0, a1, z0, z1, z2, z3 in ((.07, .85, -11.4, -11.2, -10.2, -10.35), (.93, 1.5, -11.15, -10.7, -9.8, -10.15)):
    for m in (1, -1):
        for i in range(7):
            for j in range(5):
                g = lambda u, v: Y(m * (a0 + (a1 - a0) * u), (z0 + (z1 - z0) * u) * (1 - v) + (z3 + (z2 - z3) * u) * v, .028); q = quad(g(i / 7, j / 5), g((i + 1) / 7, j / 5), g((i + 1) / 7, (j + 1) / 5), g(i / 7, (j + 1) / 5)); T += q[::-1] if m > 0 else q
plain(T, [.02, .014, .008]); W = []
for m in (1, -1): # زعنفتان مائلتان للخارج
    solid(wing([m * 7.4, .2, 5.9, 3.6], [m * 9.3, 2.5, 8.1, 1.7], .07, (-m * .77, .64, 0)), lambda P, n: buv(P, 1), 'tsar_skin.jpg', m < 0)
gear([(0, -.7, -3.55, -8.6, .5), (3.5, -.7, -3.55, 1.6, .6), (-3.5, -.7, -3.55, 1.6, .6), (3.5, -.7, -3.55, 3.1, .6), (-3.5, -.7, -3.55, 3.1, .6)]); save('tsar')
S = 2048; R = np.random.default_rng(21); im = Image.new('RGB', (S, S), (50, 51, 55)); d = ImageDraw.Draw(im, 'RGBA')
for top in (1, 0):
    X = lambda x, z: (((x / WX + .5) * .5 + (0 if top else .5)) * S, (z - Z0) / ZL * S)
    for m in (1, -1):
        le = [(m * a, b) for a, b in LE]; te = [(m * a, b) for a, b in TE]; d.polygon([X(*p) for p in le] + [X(p[0] * .97, p[1] + .85) for p in le[::-1]], fill=(31, 32, 35, 255)); d.polygon([X(*p) for p in te] + [X(p[0], p[1] - .6) for p in te[::-1]], fill=(35, 36, 39, 255))
        for _ in range(95): a, b = R.uniform(.3, 17.5), R.uniform(-12, 9.5); w, h = R.uniform(.5, 2.3), R.uniform(.5, 2.1); g = int(R.integers(-6, 8)); d.polygon([X(m * a, b), X(m * (a + w), b + w * .85), X(m * (a + w), b + w * .85 + h), X(m * a, b + h)], fill=(50 + g, 51 + g, 55 + g, 120), outline=(27, 28, 31, 180))
        for k in range(9): d.line([X(0, -11 + k * 2.1), X(m * 18.5, -11 + k * 2.1 + 18.5 * .85)], fill=(26, 27, 30, 190), width=2)
        for k in range(5): d.line([X(m * (1.9 + k * 3.4), -12), X(m * (1.9 + k * 3.4), 10.5)], fill=(29, 30, 33, 170), width=2)
        for a, e in ((7.2, 9.9), (10.8, 14), (14.4, 17.4)): p = [X(m * a, ip(TE, a)), X(m * a, ip(TE, a) - 1.7), X(m * e, ip(TE, e) - 1.6), X(m * e, ip(TE, e))]; d.line(p, fill=(18, 19, 21, 255), width=4)
        if top: d.polygon([X(m * 2.7, 5), X(m * 5.9, 4.6), X(m * 6.2, 9.6), X(m * 2.6, 9.2)], fill=(56, 48, 43, 150)); d.line([X(m * 2, -9), X(m * 6.2, -2.6)], fill=(118, 26, 20, 255), width=5)
        else: d.polygon([X(m * .05, -5), X(m * 1.45, -4.7), X(m * 1.45, 4.7), X(m * .05, 5)], outline=(120, 30, 22, 255), fill=(44, 45, 48, 255), width=4)
    for _ in range(3600): a, b = R.uniform(-19, 19), R.uniform(-13, 10); u, v = X(a, b); d.ellipse([u, v, u + 1.5, v + 1.5], fill=(30, 31, 34, 130))
noise(im, 9, 'tsar_skin.jpg', .07)
