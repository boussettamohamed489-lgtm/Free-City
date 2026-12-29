// Rubber on the road: one ring of thin dark strips, the oldest replaced by the newest
import { THREE } from './util.js';
import { groundAt } from './physics.js';
const N = 900, M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), C = new THREE.Color(); let m = null, i = 0, used = 0;
export function initSkids(scene) {
  const t = document.createElement('canvas'); t.width = 32; t.height = 4; const x = t.getContext('2d'), d = x.createImageData(32, 4); for (let j = 0; j < 128; j++) { const u = (j % 32 + .5) / 32 * 2 - 1, k = Math.min(1, (1 - Math.abs(u)) * 5) * (.72 + .28 * Math.abs(Math.sin(u * 9))); d.data.set([255, 255, 255, 255 * k], j * 4); } x.putImageData(d, 0, 0);
  m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(t), color: 0x050505, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), N); m.count = 0; m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
}
/** Lays rubber from a to b, w wide */
export function strip(a, b, w) {
  if (!m) return; Z.set(b.x - a.x, b.y - a.y, b.z - a.z); const l = Z.length(); if (l < .02 || l > 3) return; Z.divideScalar(l); X.set(Z.z, 0, -Z.x).normalize(); Y.crossVectors(Z, X); M.makeBasis(X.multiplyScalar(w), Y, Z.multiplyScalar(l * 1.04)); M.setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); m.setMatrixAt(i, M); m.instanceMatrix.needsUpdate = true; i = (i + 1) % N; used = Math.min(N, used + 1); m.count = used;
}
/** Follows a car's wheels while they slide */
export function trackSkid(c, on) {
  const S = c.sk ||= [null, null, null, null]; if (!on) { S[0] = S[1] = S[2] = S[3] = null; return; } const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
  for (let k = on > 1 ? 0 : 2; k < 4; k++) { const [lx, lz] = c.off[k]; if (c.T.moto && k & 1) continue; const lX = c.T.moto ? 0 : lx, x = c.pos.x + cs * lX + sn * lz, z = c.pos.z - sn * lX + cs * lz, y = groundAt(x, z, c.pos.y + .3, .1, .4); if (c.pen[k] < -.1 || Math.abs(y - c.pos.y) > .8) { S[k] = null; continue; } const o = S[k]; if (!o) { S[k] = { x, y: y + .018, z }; continue; } if ((x - o.x) ** 2 + (z - o.z) ** 2 < .16) continue; const n = { x, y: y + .018, z }; strip(o, n, c.T.moto ? .13 : .21); S[k] = n; }
}
