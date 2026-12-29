// The gun shop counter: every weapon turns on a stand under studio light; parts and finishes can be fitted to it.
import { THREE, clamp } from './util.js';
import { G } from './person.js';
import { GUNS, AMMO, MODS, FINISH, gunGeo, gunPts, stat, extra } from './weapons.js';
import { SKINS } from './skins.js';
import { play } from './audio.js';
const $ = i => document.getElementById(i), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; }, money = n => '$' + n.toLocaleString('en');
const Y = 640; let box, gun, bits, key, spin = 0, tilt = .12, drag = null, L = 1;
function studio() {
  box = new THREE.Group(); box.position.set(0, Y, 0); G.scene.add(box);
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; void main(){ vec3 d=normalize(p); float a=exp(-dot(d.xy-vec2(-.18,.02),d.xy-vec2(-.18,.02))*3.2)*step(d.z,0.); float f=smoothstep(-.10,-.30,d.y); vec3 c=mix(vec3(.02,.023,.028),vec3(.19,.205,.22),a); c=mix(c,c*.55,f); gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  box.add(new THREE.Mesh(new THREE.SphereGeometry(9, 32, 20), m)); gun = new THREE.Group(); box.add(gun); gun.a = new THREE.Mesh(gunGeo.star, SKINS.gunMat('base')); gun.b = new THREE.Mesh(gunGeo.star, SKINS.gunMat('base')); gun.add(gun.a, gun.b);
  const c = $('gl'); c.addEventListener('pointerdown', e => { if (G.studio) drag = [e.clientX, e.clientY]; }); addEventListener('pointermove', e => { if (!drag) return; spin += (e.clientX - drag[0]) * .008; tilt = clamp(tilt + (e.clientY - drag[1]) * .005, -.7, .9); drag = [e.clientX, e.clientY]; }); addEventListener('pointerup', () => drag = null);
}
/** Puts a weapon with its parts on the stand */
export function put(id, mods = {}) {
  if (!box) studio(); const M = SKINS.gunMat(mods.skin); gun.a.geometry = gunGeo[id]; gun.a.material = M; const x = extra(id, mods); gun.b.visible = !!x; if (x) gun.b.geometry = x; gun.b.material = M; const g = gunGeo[id]; g.computeBoundingBox(); const b = g.boundingBox, tip = mods.sup ? .16 : 0, cz = (b.max.z + b.min.z - tip) / 2, cy = (b.max.y + b.min.y) / 2; for (const m of [gun.a, gun.b]) m.position.set(0, -cy, -cz); L = Math.max(b.max.z - b.min.z + tip, (b.max.y - b.min.y) * 1.9, .3); box.visible = true; G.studio = true;
}
export function close() { G.studio = false; if (box) box.visible = false; document.body.classList.remove('arm'); $('sheet').classList.remove('arm'); }
/** Called instead of the usual camera while the stand is up */
export function stand(cam, dt, light) {
  if (!drag) spin += dt * .35; gun.rotation.set(0, Math.PI / 2 + spin, 0); const D = L * (cam.aspect > 1.5 ? 1.5 : 2.1) + .08, w = Math.tan(cam.fov * Math.PI / 360) * D * cam.aspect; if (cam.fov !== 40) { cam.fov = 40; cam.updateProjectionMatrix(); }
  cam.position.set(0, Y + Math.sin(tilt) * D, Math.cos(tilt) * D); cam.rotation.set(-tilt, 0, 0, 'YXZ'); gun.position.set(-w * .4, 0, 0); light.position.set(-w * .4 + L * .5, Y + L * .9, L * 1.0); light.intensity = 9 * L * L + .5; light.distance = 13; light.color.setHex(0xfff6ea);
}
const bar = (n, k) => { const r = el('div', 'bar'), i = el('i'), s = el('s'); s.style.width = clamp(k, .03, 1) * 100 + '%'; i.append(s); r.append(el('span', '', n), i); return r; };
/** shop: { price, ammo, pay(n), rows() extra lines for the front page, done() } */
export function open(shop, id) {
  const S = $('sheet'), B = $('list'), m = G.me; document.body.classList.add('arm'); S.classList.add('arm'); S.hidden = false; const again = () => open(shop, id), ids = Object.keys(shop.price); m.mods ||= {};
  S.querySelector('.x').textContent = id ? 'رجوع' : 'خروج'; S.querySelector('.x').onclick = () => { if (id) return open(shop); close(); S.hidden = true; S.querySelector('.x').textContent = 'خروج'; shop.done(); };
  const row = (n, d, p, off, go, pic) => { const b = el('button', 'row'); if (pic) { const c = el('canvas', 'gp'); c.width = 240; c.height = 96; c.getContext('2d').drawImage(G.hud.pic(pic), 0, 0); b.append(c); } const t = el('span', 'tx'); t.append(el('b', '', n), el('small', '', d)); b.append(t, el('em', '', p)); b.disabled = off; b.onclick = () => { play.click(1500); go(); }; B.append(b); };
  const top = B.scrollTop, was = B.dataset.p; B.innerHTML = ''; B.dataset.p = id || ''; const h = S.querySelector('h2'), note = S.querySelector('p'); note.textContent = 'رصيدك: ' + money(shop.cash());
  if (!id) { h.textContent = shop.n; put(m.gun && shop.price[m.gun] ? m.gun : 'noon', m.mods[m.gun] || {}); for (const k of ids) { const g = GUNS[k], own = m.guns?.[k]; row(g.name, g.type, own ? 'عندك' : money(shop.price[k]), false, () => open(shop, k), k); } for (const r of shop.rows(again)) row(r.n, r.d || '', r.p ? money(r.p) : r.free || '', !!r.off, r.go); B.scrollTop = was === '' ? top : 0; return; }
  const own = !!m.guns?.[id], mo = m.mods[id] || {}, g = stat(id, own ? mo : null); h.textContent = g.name; put(id, own ? mo : {});
  const st = el('div', 'bars'); st.append(bar('الضرر', g.dmg * (g.pellets || 1) / 110), bar('السرعة', Math.min(g.rate, g.burst ? 9 : 99) / 20), bar('المدى', g.fall[1] / 420), bar('الثبات', 1 - g.kick / .06), bar('المخزن', Math.sqrt(g.mag / 150))); B.append(st);
  if (!own) row('اشترِ السلاح', `مع ${g.mag * 3} طلقة`, money(shop.price[id]), false, () => { if (shop.pay(shop.price[id])) { m.give(id, g.mag * 3); m.equip(id); again(); } });
  else {
    const [n, p] = shop.ammo[g.ammo]; row('ذخيرة', `معك ${m.ammo[g.ammo] || 0}  ·  +${n} طلقة`, money(p), (m.ammo[g.ammo] || 0) >= AMMO[g.ammo].max * 3, () => { if (shop.pay(p)) { m.give(id, n); again(); } });
    const set = o => { m.mods[id] = { ...m.mods[id], ...o }; m.refit(); again(); };
    for (const k in MODS) { const q = MODS[k]; if (q.no.includes(id)) continue; const has = mo[k] !== undefined; row(q.n, q.d, has ? (mo[k] ? 'مركّب' : 'ركّبه') : money(q.p), false, () => { if (has) { play.reload(.5); set({ [k]: mo[k] ? 0 : 1 }); } else if (shop.pay(q.p)) { play.reload(.5); set({ [k]: 1 }); } }); }
    for (const k in FINISH) { const [n, p] = FINISH[k], has = k === 'base' || k === 'gold' && shop.gold || (mo.own || []).includes(k), on = (mo.skin || 'base') === k; row('طلاء ' + n, '', on ? 'مستعمل' : has ? 'استعمله' : money(p), on, () => { if (has || shop.pay(p)) set({ skin: k, own: [...new Set([...(mo.own || []), k])] }); }); }
  }
  B.scrollTop = was === id ? top : 0;
}
// ---- the red dot of a fitted laser
let dot, beam; const A = new THREE.Vector3(), E = new THREE.Vector3(), Q = new THREE.Vector3(0, 0, 1);
export function laser(me, from, dir, on) {
  if (!dot) { if (!on) return; const red = { color: new THREE.Color(5, .12, .08), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }; dot = new THREE.Sprite(new THREE.SpriteMaterial({ ...red, map: G.glowTex })); beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5), new THREE.MeshBasicMaterial({ ...red, opacity: .1 })); beam.frustumCulled = false; G.scene.add(dot, beam); }
  dot.visible = beam.visible = on; if (!on) return; const h = G.trace(from, dir, 160, me), t = Math.min(h.t, 160); E.copy(from).addScaledVector(dir, t - .03); me.muzzle(A); A.y -= .02; const d = E.distanceTo(from); dot.position.copy(E); dot.scale.setScalar(.03 + d * .007); dot.visible = h.t < 160; beam.position.copy(A); beam.quaternion.setFromUnitVectors(Q, E.sub(A).normalize()); beam.scale.set(.0016, .0016, Math.min(t, 60));
}
