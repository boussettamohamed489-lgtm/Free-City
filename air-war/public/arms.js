// التسليح الظاهر، مخزن البطن للشبحيات، وخامات 4K للطائرة المختارة
'use strict';
const BAYS = ['f35', 'f22', 'f22x', 'j20', 'j25', 'su57', 'x77', 'b21'];
const ARMS = {
  // صواريخ منفصلة تحت الجناح: تختفي واحدا واحدا مع الإطلاق
  fit(near, id, P, u) {
    u.arms = []; for (const [x, y, z, k0] of REAL[id].st) for (const m of [1, -1]) { const k = { lr: 'rad', arm: 'agm', bomb: 'agm' }[k0] || k0; const o = mslMesh(k); o.position.set(x * m, y ?? P.under(x, z) - .3, z); o.scale.setScalar(k == 'ir' ? 1.15 : 1.25); o.castShadow = o.receiveShadow = true; near.add(o); u.arms.push({ k, o }); }
    if (!BAYS.includes(id)) return; const g = u.bay = new THREE.Group(), y = P.belly, L = 4.3, W = .66, D = MATS.bayD ||= new THREE.MeshStandardMaterial({ color: 0x6d7176, roughness: .45, metalness: .35, side: THREE.DoubleSide }), I = MATS.bayI ||= new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7, emissive: 0xffffff, emissiveIntensity: .35, emissiveMap: null, map: canvasTex(128, 512, (c, w, h) => { c.fillStyle = '#15171a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) { c.fillStyle = '#c9ccc6'; c.fillRect(0, i * h / 12, w, 5); c.fillStyle = '#5d615f'; c.fillRect(8, i * h / 12 + 14, w - 16, 8); } c.fillStyle = '#d8d5c4'; c.fillRect(w * .28, 0, 5, h); c.fillRect(w * .7, 0, 5, h); }, true) }); I.emissiveMap = I.map;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, L), I); top.rotation.x = Math.PI / 2; top.position.y = y - .03; g.add(top); g.doors = [1, -1].map(m => { const h = new THREE.Group(), d = new THREE.BoxGeometry(W, .045, L); d.translate(-m * W / 2, 0, 0); const o = new THREE.Mesh(d, D); o.castShadow = true; h.add(o); for (const z of [-1.5, 0, 1.5]) { const r = new THREE.Mesh(new THREE.BoxGeometry(W * .8, .07, .07), I); r.position.set(-m * W / 2, .05, z); h.add(r); } h.position.set(m * W, y - .05, 0); h.m = m; g.add(h); return h; });
    g.y0 = y; g.k = 0; g.visible = false; near.add(g);
  },
  // المعروض تحت الجناح يطابق المتبقي فعلا
  sync(j, ammo) { const n = { ...ammo }; for (const a of j.mesh.userData.arms || []) a.o.visible = (n[a.k] = (n[a.k] | 0) - 1) >= 0; },
  take(j, w) { const L = (j.mesh.userData.arms || []).filter(a => a.k == w), v = L.filter(a => a.o.visible), a = v.length ? v[v.length - 1] : L[this.n = ((this.n | 0) + 1) % (L.length || 1)]; if (a) a.o.visible = false; return a?.o; },
  open(j, w, t) { const b = j.mesh.userData.bay; if (!b) return; j.bayT = t; if (b.held) b.remove(b.held); b.held = null; if (w) { b.held = isBomb(w) ? G.mslMesh(w) : mslMesh(w); b.held.scale.setScalar(isBomb(w) ? 1 : 1.25); b.held.position.set(0, b.y0 - .1, 0); b.add(b.held); } },
  step(j, dt) { const b = j.mesh.userData.bay; if (!b) return; j.bayT = Math.max(0, (j.bayT || 0) - dt); b.k = clamp(b.k + (j.bayT > 0 ? dt * 3.6 : -dt * 2.2), 0, 1); b.visible = b.k > .01; if (!b.visible) return; for (const d of b.doors) d.rotation.z = d.m * b.k * 1.75; if (b.held) b.held.position.y = b.y0 - .1 - .62 * sstep(.45, 1, b.k); },
  hd: null,
  async HD(id) { // دقة 4K للطائرة المختارة فقط حتى لا تمتلئ ذاكرة الجهاز
    if (LITE || this.hd == id) return; this.hd = id; const d = RAW[id]; this.list ||= fetch('hd/list.json').then(r => r.json()).catch(() => []); const l = await this.list, small = !QHI || matchMedia('(pointer:coarse)').matches && (navigator.deviceMemory || 4) <= 6;
    const get = async (n, col) => { const b = await (await fetch('hd/' + n)).blob(), op = { imageOrientation: 'flipY', colorSpaceConversion: 'none' }, o = await createImageBitmap(b, small ? { ...op, resizeWidth: n.endsWith('_r.jpg') ? 1024 : 2048, resizeQuality: 'high' } : op); const t = new THREE.Texture(o); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; if (col) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
    for (const k in d.mats) { const n = k.replace('.jpg', ''); if (!l.includes(n)) continue; try { const T = [await get(n + '.jpg', 1), await get(n + '_n.jpg'), await get(n + '_r.jpg')]; if (this.hd != id) { T.forEach(t => (t.image.close?.(), t.dispose())); return; } this.drop(id); (this.live ||= []).push([id, k, T]); for (const m of d.mats[k]) { m.map = T[0]; m.normalMap = T[1]; m.normalScale.set(.85, .85); m.roughnessMap = T[2]; m.roughness = 1; m.bumpMap = null; m.needsUpdate = true; } } catch (e) { console.warn('HD', k, e.message); } }
  },
  drop(keep) { this.live = (this.live || []).filter(([id, k, T]) => { if (id == keep) return true; for (const m of RAW[id].mats[k]) { m.map = m.bumpMap = RAW[id].tex[k]; m.normalMap = m.roughnessMap = null; m.roughness = .34; m.needsUpdate = true; } T.forEach(t => { t.dispose(); t.image.close?.(); }); return false; }); }
};
