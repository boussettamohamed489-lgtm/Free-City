// The island: where everything lies. x runs east, z runs south, metres. Pure data and height queries, no meshes.
import { clamp, lerp, smooth, noise, fbm, rng } from './util.js';
export const SEA = -1.7, CURB = .15, WALK = 4.4;
// Centre lines and widths of the city grid. 18 m roads carry two lanes each way, 12 m roads one.
export const XR = [[-600, 12], [-490, 12], [-380, 18], [-280, 12], [-180, 12], [-70, 18], [40, 12], [150, 18], [250, 12], [350, 12], [450, 12], [560, 18]].map(([c, w]) => ({ c, w }));
export const ZR = [[-520, 12], [-420, 12], [-310, 18], [-200, 12], [-100, 12], [0, 18], [110, 12], [210, 12], [320, 18], [430, 12], [530, 12]].map(([c, w]) => ({ c, w }));
export const CITY = { x0: XR[0].c - XR[0].w / 2 - 6, x1: XR.at(-1).c + XR.at(-1).w / 2 + 7, z0: ZR[0].c - 12, z1: ZR.at(-1).c + 12 };
export const AIR = { x0: -260, x1: 470, z0: -800, z1: CITY.z0, run: -690 };
export const PORT = { x0: -600, x1: -70, z: 604 };
const inPort = (x, z) => x > PORT.x0 - 12 && x < PORT.x1 && z >= CITY.z1 - 1 && z < PORT.z;
const inAir = (x, z) => x > AIR.x0 && x < AIR.x1 && z > AIR.z0 && z <= AIR.z1 + 1;
// Hill road: a loop out of the west side of town, [x, z, height]
const HP = [[-606, 0, 0], [-650, 0, .4], [-710, -22, 4], [-775, -70, 13], [-840, -120, 24], [-905, -190, 37], [-900, -270, 45], [-835, -315, 48], [-790, -375, 42], [-815, -450, 31], [-780, -520, 20], [-705, -545, 9], [-650, -520, 1.5], [-606, -520, 0]];
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export const HILL = []; for (let i = 0; i < HP.length - 1; i++) for (let k = 0; k < 14; k++) { const g = j => HP[clamp(i + j, 0, HP.length - 1)]; HILL.push([0, 1, 2].map(q => cr(g(-1)[q], g(0)[q], g(1)[q], g(2)[q], k / 14))); } HILL.push(HP.at(-1));
export const VIEW = { x: -868, z: -330, y: 50 };
// ---- terrain outside the grid, sampled every eight metres
export const HS = 8, HX0 = -1240, HZ0 = -1040, HW = 296, HD = 256, H = new Float32Array(HW * HD), RD = new Float32Array(HW * HD).fill(99);
const inCity = (x, z) => x > CITY.x0 && x < CITY.x1 && z > CITY.z0 && z < CITY.z1;
function raw(x, z) {
  const dx = Math.max(CITY.x0 - x, 0, x - CITY.x1), dz = Math.max(CITY.z0 - z, 0, z - CITY.z1); let h;
  const west = Math.max(CITY.x0 - x, 0), north = Math.max(CITY.z0 - z, 0), east = Math.max(x - CITY.x1, 0), south = Math.max(z - CITY.z1, 0);
  const d = Math.hypot(west, north), n = fbm(x * .0042 + 3, z * .0042 + 9, 5) * .5 + .5, ridge = 1 - Math.abs(noise(x * .0065 + 20, z * .0065));
  h = smooth(10, 230, d) * (16 + n * 58 + ridge * ridge * 34) + fbm(x * .03, z * .03, 3) * 2.4 * smooth(8, 60, d);
  // the airfield lies flat, with the hills keeping their distance
  const ax = Math.max(AIR.x0 - x, 0, x - AIR.x1), az = Math.max(AIR.z0 - z, 0); if (z < CITY.z0 + 1) h *= smooth(0, 150, Math.hypot(ax, az)) * smooth(700, 480, x);
  // shores
  if (east > 0) h = lerp(h * smooth(0, 60, north) * .4, 0, 1) - Math.max(0, east - 14) * .0185 - Math.max(0, east - 104) * .06 + smooth(4, 20, east) * smooth(60, 24, east) * noise(x * .06, z * .06) * .3;
  if (south > 0) h = Math.min(h, -Math.max(0, south - 10) * .026 - Math.max(0, south - 80) * .08) * (west > 0 ? 1 : 1);
  const edge = Math.max(smooth(-1000, -1170, x), smooth(-880, -1000, z), west > 0 ? smooth(380, 560, z) : 0); h = lerp(h, -14, edge);
  return Math.max(h, -14);
}
for (let j = 0; j < HD; j++) for (let i = 0; i < HW; i++) {
  const x = HX0 + i * HS, z = HZ0 + j * HS; let h = raw(x, z), b = 1e9, y = 0;
  if (x < -590 && z < 60) for (let k = 0; k < HILL.length - 1; k++) { const [ax, az, ay] = HILL[k], [bx, bz, by] = HILL[k + 1], ux = bx - ax, uz = bz - az, t = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz + 1e-6), 0, 1), d = Math.hypot(ax + ux * t - x, az + uz * t - z); if (d < b) { b = d; y = ay + (by - ay) * t; } }
  const v = Math.hypot(x - VIEW.x, z - VIEW.z); if (v < 60) h = lerp(VIEW.y - 1, h, smooth(24, 58, v));
  if (b < 70) h = lerp(y, h, smooth(11, 52, b)); RD[j * HW + i] = b; H[j * HW + i] = h;
}
const grid = (A, x, z) => { const u = clamp((x - HX0) / HS, 0, HW - 1.001), v = clamp((z - HZ0) / HS, 0, HD - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * HW + i; return (A[k] * (1 - f) + A[k + 1] * f) * (1 - g) + (A[k + HW] * (1 - f) + A[k + HW + 1] * f) * g; };
const span = (L, v) => { for (const r of L) if (Math.abs(v - r.c) < r.w / 2) return true; return false; };
/** On the carriageway of the grid? */
export const onRoad = (x, z) => inCity(x, z) && (span(XR, x) && z > ZR[0].c - 6 && z < ZR.at(-1).c + 6 || span(ZR, z) && x > XR[0].c - 6 && x < XR.at(-1).c + 9);
export function heightAt(x, z) {
  if (inCity(x, z)) return onRoad(x, z) ? 0 : CURB;
  if (inPort(x, z)) return CURB; if (inAir(x, z)) return .02; if (z >= PORT.z - 1 && z < PORT.z + 60 && x > PORT.x0 - 12 && x < PORT.x1) return -9;
  return grid(H, x, z);
}
export const slopeAt = (x, z) => Math.hypot(heightAt(x + 1, z) - heightAt(x - 1, z), heightAt(x, z + 1) - heightAt(x, z - 1)) / 2;
export const roadDist = (x, z) => inCity(x, z) || inPort(x, z) || inAir(x, z) ? 0 : grid(RD, x, z);
export const ROADS = [];
// ---- blocks
export const BLOCKS = [], blockAt = {};
const kindOf = (i, j) => {
  const x = (XR[i].c + XR[i + 1].c) / 2, z = (ZR[j].c + ZR[j + 1].c) / 2;
  if (i === 3 && (j === 4 || j === 5) || i === 4 && (j === 4 || j === 5)) return 'park';
  if (i === 10) return 'deco'; if (i === 5 && j === 4) return 'plaza';
  if (x > -80 && x < 260 && z > -210 && z < 220) return 'down'; if (z > 210 && x < -60) return 'dock'; if (x < -170 && z < -90) return 'villa'; if (i === 9 && j % 3 === 1) return 'garden'; return 'mid';
};
for (let i = 0; i < XR.length - 1; i++) for (let j = 0; j < ZR.length - 1; j++) { const b = { i, j, x0: XR[i].c + XR[i].w / 2, x1: XR[i + 1].c - XR[i + 1].w / 2, z0: ZR[j].c + ZR[j].w / 2, z1: ZR[j + 1].c - ZR[j + 1].w / 2, k: kindOf(i, j) }; b.cx = (b.x0 + b.x1) / 2; b.cz = (b.z0 + b.z1) / 2; BLOCKS.push(b); blockAt[i + ',' + j] = b; }
export const blockOf = (x, z) => BLOCKS.find(b => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1);
export const DIST = { down: 'وسط المدينة', deco: 'شارع المحيط', villa: 'التلال الخضراء', dock: 'الميناء الصناعي', mid: 'الحي الأوسط', park: 'حديقة النخيل', plaza: 'ساحة الحرية', garden: 'الحي الشرقي' };
export function zoneName(x, z) { const b = blockOf(x, z); if (b) return DIST[b.k]; if (inAir(x, z)) return 'مطار مدينة الساحل'; if (inPort(x, z)) return DIST.dock; if (inCity(x, z)) { let q = null, m = 1e9; for (const b of BLOCKS) { const d = Math.max(b.x0 - x, x - b.x1, 0) + Math.max(b.z0 - z, z - b.z1, 0); if (d < m) { m = d; q = b; } } return DIST[q.k]; } if (heightAt(x, z) < SEA) return 'المحيط'; if (x > CITY.x1 || z > CITY.z1) return 'الشاطئ'; return 'جبال الغرب'; }
// Corner of a block on the pavement: q 0 NW, 1 NE, 2 SE, 3 SW
export const corner = (b, q, o = 2.1) => [q === 0 || q === 3 ? b.x0 + o : b.x1 - o, q < 2 ? b.z0 + o : b.z1 - o];
// ---- lanes. An edge joins two neighbouring crossings; cars keep right.
export const NX = XR.length, NZ = ZR.length, node = (i, j) => ({ x: XR[i].c, z: ZR[j].c });
export const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const lanesOf = (i, j, d) => (d % 2 ? ZR[j].w : XR[i].w) > 14 ? 2 : 1;
export const laneOff = (n, l) => n === 2 ? 2.35 + l * 3.6 : 2.5;
/** Start and end of the lane leaving crossing i,j in direction d */
export function lane(i, j, d, l = 0) { const [dx, dz] = DIR[d], I = i + dx, J = j + dz, n = lanesOf(i, j, d), o = laneOff(n, Math.min(l, n - 1)), a = node(i, j), b = node(I, J), rx = -dz * o, rz = dx * o, ga = (dx ? XR[i].w : ZR[j].w) / 2 + 5, gb = (dx ? XR[I].w : ZR[J].w) / 2 + 5; return { ax: a.x + dx * ga + rx, az: a.z + dz * ga + rz, bx: b.x - dx * gb + rx, bz: b.z - dz * gb + rz, i: I, j: J, d, l }; }
export const hasNode = (i, j) => i >= 0 && j >= 0 && i < NX && j < NZ;
// Lights: 24 seconds round; neighbouring crossings are offset
export const CYC = 24; export function light(i, j, axis, t) { const p = (t + ((i + j) % 2) * 12) % CYC, q = axis ? (p + 12) % CYC : p; return q < 8.5 ? 2 : q < 11 ? 1 : 0; }
// ---- route finding over crossings, for the satnav
export function route(x0, z0, x1, z1) {
  const near = (x, z) => { let m = 1e9, r = [0, 0]; for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const d = Math.abs(XR[i].c - x) + Math.abs(ZR[j].c - z); if (d < m) { m = d; r = [i, j]; } } return r; };
  if (Math.hypot(x1 - x0, z1 - z0) < 60) return [[x0, z0], [x1, z1]]; const [a, b] = near(x0, z0), [c, d] = near(x1, z1), out = [[x0, z0]]; let i = a, j = b; out.push([XR[i].c, ZR[j].c]); const first = Math.abs(XR[c].c - XR[a].c) > Math.abs(ZR[d].c - ZR[b].c);
  if (first) { if (i !== c) out.push([XR[c].c, ZR[j].c]); if (j !== d) out.push([XR[c].c, ZR[d].c]); } else { if (j !== d) out.push([XR[i].c, ZR[d].c]); if (i !== c) out.push([XR[c].c, ZR[d].c]); } out.push([x1, z1]);
  // do not drive past the player or past the goal to a crossing behind it
  if (out.length > 3) { const [p, q, r] = out; if ((q[0] - p[0]) * (r[0] - q[0]) + (q[1] - p[1]) * (r[1] - q[1]) < 0) out.splice(1, 1); } if (out.length > 3) { const n = out.length, [p, q, r] = out.slice(n - 3); if ((q[0] - p[0]) * (r[0] - q[0]) + (q[1] - p[1]) * (r[1] - q[1]) < 0) out.splice(n - 2, 1); } return out;
}
// ---- places one can use. side: 0 north 1 east 2 south 3 west edge of a block; u along it
const at = (i, j, side, u) => { const b = blockAt[i + ',' + j], o = 2.6; return side === 0 ? [lerp(b.x0, b.x1, u), b.z0 + o] : side === 2 ? [lerp(b.x0, b.x1, u), b.z1 - o] : side === 1 ? [b.x1 - o, lerp(b.z0, b.z1, u)] : [b.x0 + o, lerp(b.z0, b.z1, u)]; };
const P = (id, t, n, a) => ({ id, t, n, x: a[0], z: a[1] });
export const PLACES = [
  P('home', 'home', 'شقتك', at(9, 5, 1, .5)), P('villa', 'home', 'فيلا التلال', at(1, 2, 2, .5)), P('pent', 'home', 'بنتهاوس وسط المدينة', at(6, 4, 0, .5)),
  P('gun1', 'gun', 'متجر السلاح', at(8, 3, 2, .4)), P('gun2', 'gun', 'متجر السلاح', at(2, 7, 1, .5)), P('wear1', 'wear', 'بوتيك المحيط', at(10, 4, 1, .5)), P('wear2', 'wear', 'أزياء المركز', at(6, 6, 2, .5)),
  P('food1', 'food', 'برجر النخيل', at(10, 6, 1, .35)), P('food2', 'food', 'شاورما الحي', at(7, 7, 0, .5)), P('food3', 'food', 'مقهى الساحة', at(5, 5, 0, .5)), P('food4', 'food', 'طاجين الدار', at(3, 2, 2, .5)),
  P('car1', 'car', 'معرض السيارات', at(8, 6, 3, .5)), P('fix1', 'fix', 'ورشة الدهان', at(4, 7, 0, .5)), P('fix2', 'fix', 'ورشة الدهان', at(8, 1, 2, .5)),
  P('hosp', 'hosp', 'المستشفى', at(4, 3, 2, .5)), P('cop', 'cop', 'مركز الشرطة', at(7, 2, 2, .5)), P('bank', 'bank', 'بنك المدينة', at(7, 4, 3, .5)), P('gym', 'gym', 'نادي اللياقة', at(9, 8, 1, .5)), P('job', 'job', 'مكتب التوظيف', at(6, 3, 2, .5)),
];
export const HELI = [{ x: 150, z: -600 }, { x: 196, z: -600 }];
export const SHOPNAMES = ['مقهى الأطلس', 'صيدلية', 'بقالة النور', 'مخبز الورد', 'هواتف زون', 'كتب وقهوة', 'حلاق النجم', 'سوبر ماركت', 'عصائر', 'زهور', 'بيتزا روما', 'مجوهرات', 'رياضة بلس', 'أثاث', 'سينما', 'سوشي'];
