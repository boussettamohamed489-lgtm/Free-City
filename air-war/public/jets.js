// الطائرات: بيانات حقيقية تقريبية + نماذج ثلاثية الأبعاد تبنى بالكود
// fus: [z من الأنف, نصف العرض, نصف الارتفاع, إزاحة y, شكل المقطع] بالمتر
'use strict';
const US = { ir: 'AIM-9X', rad: 'AIM-120D', agm: 'AGM-65', bomb: 'GBU-31' }, RU = { ir: 'R-74M', rad: 'R-77', agm: 'Kh-38', bomb: 'KAB-500' };
const JETS = {
  f35: { name: 'F-35A Lightning II', ar: 'شبح متعددة المهام', L: 15.7, span: 10.7, mass: 19500, S: 42.7, ab: 191, mil: 125, vsl: 340, g: 9, roll: 3.6, rcs: .22, gun: ['GAU-22/A عيار 25', 181, 55, 13], w: US, load: [2, 4, 2, 2], col: ['#5d6369', '#555b61', '#686e74'], gold: 1,
    fus: [[0, .03, .02, 0, 1.6], [.8, .42, .26, 0, 1.6], [2.4, .85, .6, .05, 1.6], [4.2, 1.35, .85, .05, 1.8], [6, 1.75, .95, 0, 2.4], [9, 1.85, .95, 0, 2.4], [12, 1.45, .8, 0, 2.2], [13.6, .85, .68, 0, 2], [14.2, .7, .62, 0, 2]],
    surf: [[[1.4, .12, 5.6, 7], [2, .1, 6.9, 5.4], [5.35, 0, 9.6, 1.5]], [[1.1, 0, 11.4, 2.9], [3.4, 0, 13.4, 1.3]]], fins: [[1.15, .6, 10.7, 3.1, 2.5, 13, 1.35, 22]], canopy: [4.1, 1.75, .5, .62, .55], intake: [[1.35, -.02, 4.5, 4, .42, .62]], eng: [[0, 0, 14.2, .62]] },
  f16: { name: 'F-16C Block 72', ar: 'مقاتلة خفيفة رشيقة', L: 15, span: 10, mass: 12200, S: 27.9, ab: 131, mil: 79, vsl: 410, g: 9, roll: 4.8, rcs: .75, gun: ['M61A1 عيار 20', 511, 100, 9], w: US, load: [4, 4, 4, 2], col: ['#767d83', '#5a6168', '#83898e'], gold: 1,
    fus: [[0, .02, .02, .02, 2], [.7, .2, .19, .01, 2], [2.2, .47, .47, .02, 2], [3.8, .62, .74, .02, 2], [6, .85, .85, 0, 2.2], [8.5, 1, .8, 0, 2.3], [11.5, .85, .74, .03, 2.1], [13.4, .6, .62, .04, 2], [14, .56, .58, .04, 2]],
    surf: [[[.5, .1, 4.4, 8], [1, .1, 6.7, 4.7], [4.75, .05, 9.75, 1.15]], [[.8, -.1, 11.7, 2.7], [2.8, -.28, 13.4, 1.05]]], fins: [[0, .65, 9.7, 4.3, 3.05, 12.9, 1.5, 0], [.55, -.55, 10.9, 1.3, -.8, 11.3, .8, -22]], canopy: [3.9, 1.95, .47, .68, .6], intake: [[0, -.78, 4.5, 4.6, .62, .42]], eng: [[0, .04, 14, .55]], tipMsl: 1 },
  f22: { name: 'F-22A Raptor', ar: 'شبح للتفوق الجوي', L: 18.9, span: 13.6, mass: 25000, S: 78, ab: 312, mil: 232, vsl: 415, g: 9, roll: 4.3, rcs: .18, gun: ['M61A2 عيار 20', 480, 100, 9], w: US, load: [2, 6, 0, 2], col: ['#6b7177', '#555b60', '#777d82'], gold: 1,
    fus: [[0, .03, .02, 0, 1.5], [1, .48, .28, 0, 1.5], [3, .95, .7, .05, 1.6], [5.4, 1.5, .9, .05, 2], [7.5, 2.1, .95, 0, 2.8], [11, 2.2, .92, 0, 3], [14.5, 1.95, .75, 0, 3], [16.6, 1.5, .5, 0, 3.4], [17.2, 1.4, .42, 0, 3.4]],
    surf: [[[1.7, .15, 6.4, 9], [2.1, .13, 7.8, 7], [6.8, 0, 12.1, 1.7]], [[1.8, 0, 14.3, 3.8], [4.4, 0, 16.4, 1.6]]], fins: [[1.75, .6, 12.2, 4, 2.7, 14.4, 1.9, 28]], canopy: [4.9, 2, .52, .72, .6], intake: [[1.6, .02, 5.2, 4, .55, .62]], eng: [[.75, 0, 17.2, .55, 1], [-.75, 0, 17.2, .55, 1]] },
  f15: { name: 'F-15EX Eagle II', ar: 'ثقيلة بأكبر حمولة صواريخ', L: 19.4, span: 13, mass: 24000, S: 56.5, ab: 262, mil: 158, vsl: 412, g: 9, roll: 3.8, rcs: 1.25, gun: ['M61A1 عيار 20', 500, 100, 9], w: US, load: [4, 8, 4, 4], col: ['#535a60', '#454b51', '#5d646a'],
    fus: [[0, .03, .03, -.05, 2], [1, .32, .32, -.03, 2], [3, .65, .68, 0, 2], [5, .8, .95, .08, 2], [7.4, 1, .95, .05, 2.4], [10, 1.75, .75, 0, 3.4], [14, 1.8, .65, 0, 3.6], [16.5, 1.6, .55, 0, 3], [17.3, 1.35, .45, 0, 3]],
    surf: [[[1.6, .42, 7.8, 7], [2, .42, 8.6, 6.1], [6.5, .3, 12.9, 1.7]], [[1.9, .05, 14.6, 3.6], [4.3, .05, 17, 1.7]]], fins: [[1.85, .5, 13.3, 3.4, 3.3, 16.1, 1.1, 0]], canopy: [4.7, 2.3, .55, .85, .75], intake: [[1.35, -.05, 5.7, 5.5, .5, .85]], eng: [[.78, 0, 17.2, .6], [-.78, 0, 17.2, .6]] },
  f18: { name: 'F/A-18E Super Hornet', ar: 'بحرية متعددة المهام', L: 18.3, span: 13.6, mass: 19500, S: 46.5, ab: 196, mil: 116, vsl: 375, g: 7.6, roll: 4, rcs: .8, gun: ['M61A2 عيار 20', 412, 100, 9], w: US, load: [4, 6, 4, 3], col: ['#7c8388', '#6d7479', '#888f94'],
    fus: [[0, .02, .02, -.05, 2], [1, .3, .3, -.03, 2], [3, .6, .7, 0, 2], [5.2, .75, .9, .08, 2], [8, 1.05, .9, .05, 2.4], [11, 1.4, .8, 0, 3], [14.5, 1.35, .7, 0, 3], [16.6, 1.15, .52, 0, 2.6], [17.2, 1.05, .45, 0, 2.6]],
    surf: [[[.7, .32, 3.8, 10], [1.65, .3, 6.2, 6], [2.1, .28, 8.4, 4.6], [6.75, .12, 10.6, 1.9]], [[1.3, -.05, 14, 3], [3.6, -.1, 16.3, 1.5]]], fins: [[1.15, .55, 11.2, 3.1, 2.75, 13.7, 1.3, 20]], canopy: [4.4, 1.95, .5, .78, .72], intake: [[1.2, -.32, 7.4, 4, .45, .5]], eng: [[.55, 0, 17.1, .52], [-.55, 0, 17.1, .52]], tipMsl: 1 },
  a10: { name: 'A-10C Thunderbolt II', ar: 'مدمرة الدبابات', L: 16.3, span: 17.5, mass: 15000, S: 47, ab: 81, mil: 81, vsl: 205, g: 7, roll: 2.3, rcs: 1.2, hp: 170, gun: ['GAU-8/A عيار 30', 1174, 65, 26], w: US, load: [2, 0, 6, 6], col: ['#5f666a', '#54595d', '#6a7074'],
    fus: [[0, .15, .15, -.2, 2], [.4, .42, .5, -.15, 2], [2, .65, .85, 0, 2.2], [4, .68, 1, .08, 2.3], [8, .65, .85, .05, 2.4], [12, .5, .62, .15, 2.2], [15, .25, .35, .25, 2], [16, .06, .1, .3, 2]],
    surf: [[[.5, -.55, 5.9, 3.05], [2.9, -.55, 5.9, 3.05], [8.7, .15, 6.6, 2]], [[.2, .3, 13.6, 2.1], [2.85, .3, 13.7, 2]]], fins: [[2.85, -.35, 13.1, 2.7, 2.7, 13.7, 1.7, 0]], canopy: [2.9, 1.5, .5, .75, .72], intake: [], eng: [[1.35, 1.15, 11.6, .5, 0, 3.2], [-1.35, 1.15, 11.6, .5, 0, 3.2]], noAB: 1 },
  su35: { name: 'Su-35S Flanker-E', ar: 'مناورة خارقة بدفع موجّه', L: 21.9, span: 15.3, mass: 25500, S: 62, ab: 284, mil: 172, vsl: 390, g: 9, roll: 3.9, aoa: 38, rcs: 1.1, gun: ['GSh-30-1 عيار 30', 150, 25, 24], w: RU, load: [4, 6, 4, 3], col: ['#5d7080', '#3f4e5b', '#7c8d99'],
    fus: [[0, .03, .03, -.35, 2], [1.2, .38, .38, -.3, 2], [3.4, .75, .8, -.12, 2], [5.5, .85, 1, .05, 2], [8, .95, .85, .1, 2.1], [11, 1.5, .55, .12, 2.6], [15, 1.4, .42, .1, 2.6], [18.5, .55, .4, .08, 2], [20.5, .28, .28, .08, 2], [21.6, .08, .08, .08, 2]],
    surf: [[[.6, .12, 5.6, 12.5], [1.6, .12, 7.4, 9.6], [2.2, .12, 9.4, 6.7], [7.4, .1, 14.6, 1.9]], [[2.1, -.05, 16.3, 3.6], [4.9, -.05, 18.8, 1.6]]], fins: [[2.15, .1, 13.8, 4, 3.5, 16.7, 1.7, 0]], canopy: [5.1, 2, .52, .82, .75], intake: [[1.25, -.72, 8, 9.5, .55, .62]], eng: [[1.25, -.42, 19.2, .6], [-1.25, -.42, 19.2, .6]], tipMsl: 1 },
  su57: { name: 'Su-57 Felon', ar: 'الشبح الروسي', L: 20.1, span: 14.1, mass: 26000, S: 78.8, ab: 294, mil: 186, vsl: 400, g: 9, roll: 4.1, aoa: 36, rcs: .32, gun: ['GSh-30-1 عيار 30', 150, 25, 24], w: { ...RU, rad: 'R-77M' }, load: [2, 4, 2, 2], col: ['#7f8a93', '#4a545c', '#aab3b8'],
    fus: [[0, .03, .02, -.1, 1.6], [1, .42, .3, -.08, 1.6], [3.2, .88, .75, .02, 1.7], [5.4, 1.05, .95, .08, 1.9], [8, 1.2, .8, .08, 2.2], [11.5, 1.5, .5, .08, 2.6], [15.5, 1.1, .42, .08, 2.4], [18.4, .4, .28, .08, 2], [19.8, .06, .08, .08, 2]],
    surf: [[[.8, .1, 5.2, 12.4], [2, .1, 6.8, 10.3], [2.5, .08, 9.1, 7.2], [6.9, .04, 14, 1.8]], [[2, 0, 15.5, 3.6], [4.8, 0, 18, 1.6]]], fins: [[1.95, .25, 14.1, 3, 2.3, 16, 1.6, 26]], canopy: [4.8, 1.9, .52, .75, .7], intake: [[1.5, -.5, 7.6, 9, .6, .5]], eng: [[1.5, -.28, 18.3, .58], [-1.5, -.28, 18.3, .58]] },
  mig29: { name: 'MiG-29SMT Fulcrum', ar: 'اعتراضية سريعة قريبة المدى', L: 17.3, span: 11.4, mass: 15300, S: 38, ab: 163, mil: 100, vsl: 415, g: 9, roll: 4, rcs: .95, gun: ['GSh-30-1 عيار 30', 150, 25, 24], w: { ...RU, ir: 'R-73', agm: 'Kh-29' }, load: [4, 2, 2, 2], col: ['#76806f', '#565f52', '#8d958a'],
    fus: [[0, .02, .02, -.25, 2], [1, .32, .32, -.2, 2], [2.9, .62, .68, -.05, 2], [4.8, .72, .88, .08, 2], [7, .82, .78, .1, 2.1], [10, 1.25, .5, .1, 2.6], [13.5, 1.1, .4, .08, 2.6], [15.8, .4, .25, .05, 2], [16.4, .2, .15, .05, 2]],
    surf: [[[.6, .1, 4.4, 10], [1.5, .1, 6.6, 7], [1.9, .08, 7.8, 5.5], [5.6, -.05, 10.9, 1.6]], [[1.7, 0, 13.2, 2.9], [3.8, 0, 15.6, 1.3]]], fins: [[1.7, .1, 10.8, 3.6, 2.9, 13.4, 1.3, 6]], canopy: [4.2, 1.75, .48, .75, .7], intake: [[1.02, -.6, 6.2, 8, .46, .5]], eng: [[1.02, -.32, 15.9, .52], [-1.02, -.32, 15.9, .52]] },
  typhoon: { name: 'Eurofighter Typhoon', ar: 'أوروبية بجناح دلتا', L: 15.96, span: 10.95, mass: 15500, S: 51.2, ab: 180, mil: 120, vsl: 420, g: 9, roll: 4.4, rcs: .55, gun: ['BK-27 عيار 27', 150, 28, 19], w: { ir: 'IRIS-T', rad: 'Meteor', agm: 'Brimstone', bomb: 'Paveway IV' }, load: [4, 4, 6, 4], col: ['#858c91', '#7a8186', '#91979b'],
    fus: [[0, .02, .02, .05, 2], [.9, .28, .28, .04, 2], [2.8, .58, .65, .05, 2], [4.6, .68, .92, .05, 2], [7, .95, .95, 0, 2.6], [10, 1.15, .85, 0, 2.8], [13, 1.05, .7, 0, 2.6], [14.6, .9, .5, 0, 2.4]],
    surf: [[[.8, -.35, 6, 8.6], [1.2, -.35, 6.6, 7.9], [5.4, -.45, 12.2, 1.6]], [[.55, .22, 2.4, 1.7], [2.05, .02, 4, .6]]], fins: [[0, .8, 9.2, 4.8, 3.1, 13, 1.6, 0]], canopy: [4.1, 1.8, .48, .78, .68], intake: [[0, -.92, 5, 5, .85, .45]], eng: [[.47, -.05, 14.6, .45], [-.47, -.05, 14.6, .45]], tipPod: 1 },
  rafale: { name: 'Dassault Rafale C', ar: 'فرنسية لكل المهام', L: 15.3, span: 10.9, mass: 14500, S: 45.7, ab: 150, mil: 100, vsl: 385, g: 9, roll: 4.5, rcs: .55, gun: ['30M791 عيار 30', 125, 42, 24], w: { ir: 'MICA IR', rad: 'Meteor', agm: 'AASM', bomb: 'GBU-24' }, load: [4, 4, 4, 3], col: ['#6a7076', '#5d6368', '#757b80'],
    fus: [[0, .02, .02, -.05, 2], [.9, .3, .3, -.03, 2], [2.7, .6, .65, .02, 2], [4.4, .7, .9, .05, 2], [6.5, 1, .95, 0, 2.1], [9.5, 1.15, .82, 0, 2.4], [12.5, 1, .65, 0, 2.4], [14.2, .88, .5, 0, 2.4]],
    surf: [[[.8, 0, 5.6, 8], [1.15, 0, 6.2, 7.2], [5.35, -.08, 11.3, 1.6]], [[.85, .4, 4.3, 1.9], [2.6, .42, 5.8, .75]]], fins: [[0, .75, 8.6, 4.5, 3, 12.3, 1.5, 0]], canopy: [4, 1.7, .47, .75, .68], intake: [[.95, -.38, 5, 4, .42, .48]], eng: [[.45, 0, 14.2, .43], [-.45, 0, 14.2, .43]], tipMsl: 1 },
  j20: { name: 'J-20 Mighty Dragon', ar: 'شبح بعيدة المدى', L: 21.2, span: 13, mass: 27000, S: 73, ab: 290, mil: 180, vsl: 400, g: 9, roll: 3.7, rcs: .28, gun: null, w: { ir: 'PL-10', rad: 'PL-15', agm: 'KD-88', bomb: 'LS-6' }, load: [2, 6, 2, 2], col: ['#474e54', '#3d4449', '#535a60'], gold: 1,
    fus: [[0, .03, .02, 0, 1.6], [1.1, .46, .3, 0, 1.6], [3.4, .95, .75, .05, 1.7], [6, 1.4, .95, .05, 2], [8.5, 1.8, .95, 0, 2.7], [13, 1.85, .88, 0, 2.8], [17, 1.55, .72, 0, 2.6], [19.4, 1.25, .5, 0, 2.6]],
    surf: [[[1.6, .1, 9, 9.4], [2, .08, 10, 8.3], [6.4, -.05, 15.3, 1.9]], [[1.55, .42, 6.6, 2.9], [3.8, .72, 8.9, 1.2]]], fins: [[1.45, .6, 15.4, 3.2, 2.2, 17.5, 1.6, 24], [1.3, -.45, 16, 2.6, -1, 17, 1.4, -24]], canopy: [5.3, 2.1, .55, .78, .68], intake: [[1.5, -.05, 6.2, 4, .5, .65]], eng: [[.68, 0, 19.4, .58], [-.68, 0, 19.4, .58]] },
};
const JET_IDS = Object.keys(JETS);

function mergeGeo(list) {
  const P = [], N = [], U = [], I = []; let o = 0;
  for (const g of list) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); u ? U.push(u.getX(i), u.getY(i)) : U.push(0, 0); }
    if (g.index) for (const i of g.index.array) I.push(i + o); else for (let i = 0; i < p.count; i++) I.push(i + o);
    o += p.count;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
function loft(rings, uvs, cap) { // حلقات من النقاط => سطح أملس
  const m = rings[0].length, P = [], U = [], I = [];
  rings.forEach((r, i) => r.forEach((p, j) => { P.push(...p); U.push(...uvs(p, i / (rings.length - 1), j / (m - 1))); }));
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + 1, c = a + m, d = c + 1; I.push(a, c, b, b, c, d); }
  if (cap) for (const e of cap) { const b = e * m; for (let j = 1; j < m - 1; j++) I.push(b, b + j, b + j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  // لحام درزة الدوران
  const n = g.attributes.normal; if (!cap) for (let i = 0; i < rings.length; i++) { const a = i * m, b = a + m - 1, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
const spow = (x, p) => Math.sign(x) * Math.pow(Math.abs(x), p);
const ring = (w, h, x, y, z, n, m) => Array.from({ length: m + 1 }, (_, i) => { const a = i / m * Math.PI * 2 - Math.PI / 2; return [x + w * spow(Math.cos(a), 2 / n), y + h * spow(Math.sin(a), 2 / n), z]; });
function stationsAt(S, z) {
  let i = 0; while (i < S.length - 2 && z > S[i + 1][0]) i++;
  const a = S[Math.max(0, i - 1)], b = S[i], c = S[i + 1], d = S[Math.min(S.length - 1, i + 2)], t = (z - b[0]) / (c[0] - b[0]), h = c[0] - b[0];
  return [1, 2, 3, 4].map(k => { const m1 = (c[k] - a[k]) / ((c[0] - a[0]) || 1) * h, m2 = (d[k] - b[k]) / ((d[0] - b[0]) || 1) * h, t2 = t * t, t3 = t2 * t, v = (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * c[k] + (t3 - t2) * m2; return k == 3 ? v : Math.max(.01, v); });
}
const FOIL = [[0, 0], [.03, .45], [.12, .8], [.35, 1], [.7, .6], [1, .03], [1, -.03], [.7, -.6], [.35, -1], [.12, -.8], [.03, -.45], [0, 0]];
function surface(sec, L, span) { // sec: [x,y,zLE,chord,nx,ny,t]
  const r = sec.map(s => FOIL.map(f => [s[0] + s[4] * f[1] * s[6] * s[3], s[1] + s[5] * f[1] * s[6] * s[3], s[2] + f[0] * s[3]]));
  return loft(r, p => sec[0][4] ? [p[1] / 8 + .5, p[2] / L] : [p[0] / span + .5, p[2] / L], [r.length - 1]);
}
function paint(id) {
  const J = JETS[id], R = rng(id.length * 991 + id.charCodeAt(1) * 77 + id.charCodeAt(id.length - 1)), S = 1024;
  return canvasTex(S, S, c => {
    c.fillStyle = J.col[0]; c.fillRect(0, 0, S, S); c.filter = 'blur(9px)';
    for (let i = 0; i < 26; i++) { c.fillStyle = J.col[1 + (i & 1)]; c.beginPath(); let x = R() * S, y = R() * S; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28, r = 50 + R() * 95; c.lineTo(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r); } c.fill(); }
    c.filter = 'none';
    for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(${R() < .6 ? '0,0,0' : '255,255,255'},${R() * .045})`; c.fillRect(R() * S, R() * S, 2 + R() * 7, 6 + R() * 60); }
    c.lineWidth = 1.6; // خطوط الألواح
    for (let i = 0; i < 26; i++) { const y = (i + R() * .6) / 26 * S; c.strokeStyle = 'rgba(12,14,16,.26)'; c.beginPath(); c.moveTo(0, y); c.lineTo(S, y); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.07)'; c.beginPath(); c.moveTo(0, y + 2); c.lineTo(S, y + 2); c.stroke(); }
    for (let i = 0; i < 190; i++) { c.strokeStyle = 'rgba(12,14,16,.24)'; const x = R() * S, y = R() * S, w = 14 + R() * 70, h = 14 + R() * 60; if (R() < .55) c.strokeRect(x, y, w, h); else { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + h * 1.6); c.stroke(); } }
    for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(10,12,14,.3)'; c.fillRect(R() * S, Math.round(R() * 60) * 17, 1.6, 1.6); }
    c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, S * .86, S, S * .14);
  }, true);
}
const JCACHE = {};
let MSL_GEO, MATS;
function missileGeo(L, r) {
  const b = new THREE.CylinderGeometry(r, r, L * .86, 10); b.rotateX(Math.PI / 2); b.translate(0, 0, L * .07);
  const n = new THREE.ConeGeometry(r, L * .14, 10); n.rotateX(-Math.PI / 2); n.translate(0, 0, -L * .43); const l = [b, n];
  for (const [z, s, h] of [[.36, .5, 2.6], [-.18, .3, 1.8]]) for (let k = 0; k < 2; k++) { const f = new THREE.BoxGeometry(r * 2 * h, .012, L * s * .28); f.rotateZ(Math.PI / 4 + k * Math.PI / 2); f.translate(0, 0, L * z); l.push(f); }
  return mergeGeo(l);
}
function jetParts(id) {
  if (JCACHE[id]) return JCACHE[id];
  const J = JETS[id], L = J.L, z0 = L * .56, body = [], dark = [], metal = [], F = J.fus, zE = F[F.length - 1][0], rings = [];
  MSL_GEO ||= missileGeo(3.2, .085);
  for (let i = 0; i <= 56; i++) { const z = zE * Math.pow(i / 56, 1.25), s = stationsAt(F, z); rings.push(ring(s[0], s[1], 0, s[2], z, s[3], 28)); }
  body.push(loft(rings, (p, u, v) => [v, p[2] / L], null)); { const e = stationsAt(F, zE); dark.push(loft([ring(e[0], e[1], 0, e[2], zE, e[3], 28), ring(.01, .01, 0, e[2], zE - .15, 2, 28)], () => [0, 0])); }
  J.surf.forEach((s, k) => { for (const m of [1, -1]) body.push(surface(s.map(a => [a[0] * m, a[1], a[2], a[3], 0, 1, k ? .022 : .026]), L, J.span)); });
  for (const f of J.fins) { const [x, y, z, ch, h, zt, ct, cant] = f, a = cant * Math.PI / 180, sg = Math.sign(h);
    for (const m of x ? [1, -1] : [1]) body.push(surface([0, 1].map(t => [m * (x + Math.abs(h) * t * Math.sin(Math.abs(a)) * (sg < 0 ? 1 : 1)), y + h * t * Math.cos(a), lerp(z, zt, t), lerp(ch, ct, t), Math.cos(a), -m * sg * Math.sin(Math.abs(a)), .028]), L, J.span)); }
  for (const [x, y, z, len, w, h] of J.intake) for (const m of x ? [1, -1] : [1]) {
    const rr = [0, .12, .4, .75, 1].map((t, i) => ring(w * [.96, 1.02, 1, .85, .5][i], h * [.96, 1.02, 1, .8, .35][i], x * m * (1 - t * t * .25), y * (1 - t * t * .3), z + len * t, 4.5, 20).map(p => [p[0], p[1], p[2] + (t == 0 ? (y < -.3 ? (y - p[1]) * -.35 : (Math.abs(p[0]) - x) * .5) : 0)]));
    body.push(loft(rr, (p, u, v) => [v * .4, p[2] / L]));
    dark.push(loft([rr[0].map(p => [x * m + (p[0] - x * m) * .93, y + (p[1] - y) * .93, p[2] + .03]), ring(w * .5, h * .5, x * m * .9, y, z + .9, 3, 20), ring(.01, .01, x * m * .9, y, z + .9, 3, 20)], () => [0, 0]));
  }
  const eng = J.eng.map(([x, y, z, r, flat, nac]) => {
    const n = flat ? 4.5 : 2, sy = flat ? .62 : 1;
    if (nac) body.push(loft([ring(r * 1.0, r * 1.0, x, y, z - nac, 2, 20), ring(r * 1.32, r * 1.32, x, y, z - nac * .75, 2, 20), ring(r * 1.25, r * 1.25, x, y, z - nac * .3, 2, 20), ring(r, r, x, y, z, 2, 20)], (p, u, v) => [v * .3, u * .3])), dark.push(loft([ring(r, r, x, y, z - nac + .02, 2, 20), ring(.01, .01, x, y, z - nac + .2, 2, 20)], () => [0, 0])), body.push(surface([[x * .3, .6, z - 2, 1.8, 0, 1, .08], [x * .75, y, z - 2, 1.8, 0, 1, .08]], L, J.span));
    else if (r) body.push(loft([ring(r * .9, r * .9 * sy, x, y, z - 4.5, n, 20), ring(r * 1.16, r * 1.16 * sy, x, y, z - 2.2, n, 20), ring(r * 1.08, r * 1.08 * sy, x, y, z, n, 20)], (p, u, v) => [v * .4, p[2] / L]));
    const e = nac ? .35 : .95; metal.push(loft([ring(r * 1.06, r * 1.06 * sy, x, y, z - .05, n, 24), ring(r, r * sy, x, y, z + e * .4, n, 24), ring(r * .8, r * .8 * sy, x, y, z + e, n, 24), ring(r * .74, r * .74 * sy, x, y, z + e - .02, n, 24), ring(r * .85, r * .85 * sy, x, y, z, n, 24)], (p, u, v) => [v, u]));
    return [x, y, z + e, r * .74, sy];
  });
  const [cz, cl, cw, ch, cy] = J.canopy, can = [];
  for (let i = 0; i <= 18; i++) { const t = i / 18, k = Math.pow(Math.sin(Math.PI * Math.pow(t, .72)), .62), f = stationsAt(F, cz - cl + t * cl * 2.15); can.push(ring(Math.max(.01, cw * k), Math.max(.01, ch * k), 0, Math.max(cy * .72, f[2] + f[1] * .62), cz - cl + t * cl * 2.15, 2, 20)); }
  const canopy = loft(can, () => [0, 0]);
  // تسليح ظاهر تحت الجناح (الشبحيات تحمل داخليا)
  const st = [], sf = J.surf[0], tip = sf[sf.length - 1], rt = sf[sf.length - 2], stealth = J.rcs < .4;
  const add = (x, y, z, s) => { const g = MSL_GEO.clone(); g.scale(s, s, s); g.translate(x, y, z); st.push(g); };
  if (!stealth) for (const m of [1, -1]) { for (const t of [.25, .48, .7]) { const x = lerp(rt[0], tip[0], t), zz = lerp(rt[2], tip[2], t) + lerp(rt[3], tip[3], t) * .42, y = lerp(rt[1], tip[1], t); const p = new THREE.BoxGeometry(.07, .3, 1.5); p.translate(x * m, y - .2, zz); dark.push(p); add(x * m, y - .44, zz, t < .5 ? 1.15 : .95); } }
  if (J.tipMsl) for (const m of [1, -1]) add((tip[0] + .1) * m, tip[1], tip[2] + tip[3] * .4, .92);
  if (J.tipPod) for (const m of [1, -1]) add((tip[0] + .1) * m, tip[1], tip[2] + tip[3] * .5, .8);
  const gear = []; for (const [x, z] of [[0, L * .27], [1.25, L * .6], [-1.25, L * .6]]) { const s = new THREE.CylinderGeometry(.07, .07, 1.5, 6); s.translate(x, -1.35, z); const w = new THREE.CylinderGeometry(.36, .36, .24, 14); w.rotateZ(Math.PI / 2); w.translate(x, -1.85, z); gear.push(s, w); }
  const mk = l => { const g = mergeGeo(l); g.translate(0, 0, -z0); return g; };
  canopy.translate(0, 0, -z0);
  return JCACHE[id] = { body: mk(body), dark: mk(dark), metal: mk(metal), stores: st.length ? mk(st) : null, gear: mk(gear), canopy, eng: eng.map(e => [e[0], e[1], e[2] - z0, e[3], e[4]]), tip: [tip[0], tip[1], tip[2] + tip[3] - z0], map: paint(id) };
}
function flameMat() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, uT: uTime },
    vertexShader: 'varying vec2 u; varying float f; void main(){ u=uv; vec3 n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); f=abs(dot(n,normalize(p.xyz))); gl_Position=projectionMatrix*p; }',
    fragmentShader: `varying vec2 u; varying float f; uniform float k,uT; void main(){ float x=1.-u.y; float d=.55+.45*cos(x*34.); float a=pow(1.-x,1.7)*pow(f,1.6)*k*(.9+.1*sin(uT*90.+x*9.));
vec3 c=mix(vec3(1.9,.62,.22),vec3(.65,.6,1.9),exp(-x*5.))*mix(1.,d*1.9,.75*(1.-x)); gl_FragColor=vec4(c*a*1.7,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
}
function makeJet(id) {
  const P = jetParts(id), J = JETS[id], g = new THREE.Group();
  MATS ||= { dark: new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: .95, side: THREE.DoubleSide }), metal: new THREE.MeshStandardMaterial({ color: 0x4d4843, roughness: .42, metalness: .9, side: THREE.DoubleSide }), stores: new THREE.MeshStandardMaterial({ color: 0xa9adae, roughness: .5, metalness: .2 }), gear: new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: .8 }),
    gold: new THREE.MeshStandardMaterial({ color: 0x54401c, roughness: .06, metalness: .92, envMapIntensity: 1.6, side: THREE.DoubleSide }), glass: new THREE.MeshStandardMaterial({ color: 0x1c2529, roughness: .06, metalness: .85, envMapIntensity: 1.5, side: THREE.DoubleSide }) };
  P.mat ||= new THREE.MeshStandardMaterial({ map: P.map, roughness: .52, metalness: .28, envMapIntensity: .95, side: THREE.DoubleSide });
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  add(P.body, P.mat); add(P.dark, MATS.dark); add(P.metal, MATS.metal); add(P.canopy, J.gold ? MATS.gold : MATS.glass);
  if (P.stores) add(P.stores, MATS.stores);
  g.userData.gear = add(P.gear, MATS.gear); g.userData.gear.visible = false;
  const fm = flameMat(), glow = new THREE.MeshBasicMaterial({ color: 0xff7a30 }); g.userData.flame = fm; g.userData.glow = glow; g.userData.cones = [];
  for (const [x, y, z, r, sy] of P.eng) {
    const d = new THREE.Mesh(new THREE.CircleGeometry(r * .98, 20), glow); d.position.set(x, y, z - .35); d.scale.y = sy; g.add(d);
    if (J.noAB) continue;
    for (const [s, l] of [[1, 6.4], [.55, 4.2]]) { const c = new THREE.CylinderGeometry(r * s * 1.02, r * s * .12, l, 20, 12, true); c.rotateX(-Math.PI / 2); c.translate(0, 0, l / 2); const o = new THREE.Mesh(c, fm); o.position.set(x, y, z - .1); o.scale.y = sy; o.renderOrder = 5; g.add(o); g.userData.cones.push(o); }
  }
  g.userData.tip = P.tip; return g;
}
function setEngine(g, thr, dt) { // thr: 0..1 عادي، حتى 1.3 حارق
  const u = g.userData, ab = clamp((thr - 1) / .3, 0, 1); u.flame.uniforms.k.value += (ab - u.flame.uniforms.k.value) * Math.min(1, dt * 6);
  const k = u.flame.uniforms.k.value; for (const c of u.cones) { c.visible = k > .02; c.scale.z = .5 + k * .6; }
  u.glow.color.setRGB(.06 + thr * .5 + ab * 1.6, .015 + thr * .12 + ab * .7, .01 + ab * .3);
}

// أهداف أرضية
function groundModel(kind) {
  const B = (w, h, d, x, y, z, rx, rz) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; }, C = (r, l, x, y, z, rx, rz, n) => { const g = new THREE.CylinderGeometry(r, r, l, n || 10); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; };
  const wh = (n, w, l, r) => { const a = []; for (let i = 0; i < n; i++) for (const m of [1, -1]) a.push(C(r, .5, m * w, r, -l / 2 + i * l / (n - 1), 0, Math.PI / 2)); return a; };
  let g, col = 0x4a4a36;
  if (kind == 'tank') g = [B(3.4, .9, 7, 0, 1.15, 0), B(.7, 1, 7.2, 1.6, .7, 0), B(.7, 1, 7.2, -1.6, .7, 0), B(2.4, .8, 3.2, 0, 2, .3), C(.11, 5.4, 0, 2.05, -3.8, Math.PI / 2), B(.8, .4, .8, .5, 2.55, .5), ...wh(6, 1.6, 6, .42)];
  else if (kind == 'sam') g = [B(3, .8, 11, 0, 1.6, 0), B(2.8, 1.8, 2.4, 0, 2.6, -4.6), ...wh(4, 1.3, 9, .65), ...[[-.75, 2.9], [.75, 2.9], [-.75, 4.1], [.75, 4.1]].map(([x, y]) => C(.52, 7.4, x, y + 1.6, 1.4, Math.PI / 2 - .75))];
  else if (kind == 'aaa') g = [B(3.2, 1.1, 6.6, 0, 1.2, 0), ...wh(6, 1.5, 5.6, .42), B(2.6, 1.2, 2.8, 0, 2.3, 0), ...[-1.1, -.8, .8, 1.1].map(x => C(.07, 3.6, x, 3.3, -2, Math.PI / 2 - .6)), B(1.6, 1, .2, 0, 3.6, 1.3)];
  else if (kind == 'art') g = [B(3.2, 1.1, 6.8, 0, 1.2, 0), ...wh(6, 1.5, 5.8, .42), B(2.9, 1.5, 3.6, 0, 2.5, 1), C(.17, 7.4, 0, 4.2, -3.2, Math.PI / 2 - .5)];
  else if (kind == 'radar') g = [B(3, .8, 9, 0, 1.6, 0), ...wh(4, 1.3, 7, .6), B(2.7, 1.7, 2.2, 0, 2.6, -3.6), C(.35, 5, 0, 4, 1), B(7, 4.4, .4, 0, 7.4, 1, -.25)];
  else { g = [B(34, 8, 24, 0, 4, 0), B(22, 5, 15, 0, 10.5, 0), C(.25, 22, 8, 18, 0), C(.25, 16, -7, 16, 3), B(8, 3, 26, 0, 1.5, 0)]; col = 0x57544c; }
  const m = new THREE.Mesh(mergeGeo(g), new THREE.MeshStandardMaterial({ color: col, roughness: .85, metalness: .15 }));
  if (kind != 'hq') m.scale.setScalar(1.5); return m;
}
