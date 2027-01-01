import { SPEC, buildCar } from '../src/carmesh.js'; import { TWO } from '../src/fleet.js'; import '../src/cars.js';

const bad = g => { const P = g.attributes.position.array; let n = 0; for (const v of P) if (v !== v) n++; return n; };
for (const k in SPEC) { if (!k.startsWith('f_')) continue; const b = buildCar(SPEC[k]); if (bad(b.g) + bad(b.gl)) { const o = [k, bad(b.g), bad(b.gl), 'nodet', bad(buildCar({ ...SPEC[k], det: undefined }).g)]; for (const q of ['gut', 'pil']) { const G = { ...SPEC[k].gh }; delete G[q]; o.push(q, bad(buildCar({ ...SPEC[k], det: undefined, gh: G }).g)); } console.log(o.join(' ')); } }
for (const k in TWO) { const q = TWO[k][0](); console.log(k, q.g.index.count / 3 | 0, bad(q.g)); }
