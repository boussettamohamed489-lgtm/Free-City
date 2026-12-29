import { THREE } from './util.js';
// Dances and gestures performed by real people (Microsoft Rocketbox motion capture, MIT), on the game's fourteen bones, twenty poses a second, looped offline.
const BN = ['hips', 'spine', 'chest', 'head', 'uaL', 'faL', 'uaR', 'faR', 'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR'], qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3();
export const DANCES = {}; let ready = null;
export const loadDances = () => ready ||= import('./dance-data.js').then(m => { const raw = atob(m.default), by = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) by[i] = raw.charCodeAt(i); const n = new DataView(by.buffer).getUint32(0, true), idx = JSON.parse(new TextDecoder().decode(new Uint8Array(by.buffer, 4, n))); for (const k in idx) { const [f, o] = idx[k]; DANCES[k] = { f, h: new Int16Array(by.buffer, 4 + n + o, f * 3), q: new Int16Array(by.buffer, 4 + n + o + f * 6, f * 56) }; } });
// Puts the bones b into dance k at time t, blended over the pose they are in by w
export function dancePose(b, k, t, w) {
  const d = DANCES[k]; if (!d) { loadDances(); return; } const x = t * 20 % d.f, i = Math.floor(x), j = (i + 1) % d.f, u = x - i; va.fromArray(d.h, i * 3); vb.fromArray(d.h, j * 3); b.hips.position.lerp(va.lerp(vb, u).multiplyScalar(1e-4), w);
  for (let n = 0; n < 14; n++) { qa.fromArray(d.q, (i * 14 + n) * 4); qb.fromArray(d.q, (j * 14 + n) * 4); qa.normalize().slerp(qb.normalize(), u); b[BN[n]].quaternion.slerp(qa, w); }
}
