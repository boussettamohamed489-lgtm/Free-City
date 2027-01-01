p='src/chars.js';s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:80]
    s=s.replace(a,b)
r("SRC[k] = { g, head: bb,","""
    // bare arms and hands get their own numbers, so that a hero can wear sleeves and gloves
    const up = new THREE.Box3().setFromBufferAttribute(P); for (const q of [hi, m.lo]) { const J = q.geometry.attributes.skinIndex, Wt = q.geometry.attributes.skinWeight, A = q.geometry.attributes._mid; for (let i = 0; i < A.count; i++) { if (!/^Body:Skin/.test(mats[k][A.getX(i)].k)) continue; let b = 0; for (let c = 1; c < 4; c++) if (Wt.getComponent(i, c) > Wt.getComponent(i, b)) b = c; const n = sk.bones[J.getComponent(i, b)].name; A.setX(i, /UpperArm|LowerArm/.test(n) ? 14 : /Wrist|Index|Middle|Ring|Pinky|Thumb/.test(n) ? 15 : A.getX(i)); } }
    SRC[k] = { g, bind: up, head: bb,""")
r("while (pal.length < 16) { pal.push(new THREE.Color(1, 0, 1)); hide.push(0); }","while (pal.length < 16) { pal.push(new THREE.Color(pal.length === 14 ? (h.sleeve ?? h.skin) : pal.length === 15 ? (h.glove ?? h.skin) : 0xff00ff)); hide.push(0); }")
r("while (skinId.length < 16) skinId.push(0);","while (skinId.length < 16) skinId.push(skinId.length === 14 ? (h.sleeve ?? h.skin) === h.skin ? 1 : 0 : skinId.length === 15 ? h.glove ? 0 : 1 : 0);")
r("(p === 5 && /Hair/.test(m.k))","(p === 5 && /Hair/.test(m.k)) || /^Head:(Gold|White)/.test(m.k) || (h.gear.some(g => g[0] !== 'mask' && g[0] !== 'choker') && /^Head:(Black|DarkBrown|Brown)/.test(m.k))")
r("m.scale.set(k * 1.02, k * 1.12, k * 1.06);","m.scale.set(k * 1.04, s.y * .5, s.z * .52);")
open(p,'w').write(s)
p='tools/prev/chars.js';s=open(p).read()
r("c.position.set(0, 3.4, 17); c.lookAt(0, 2.0, 0);","if (location.hash === '') { c.fov = 16; c.updateProjectionMatrix(); c.position.set(0, 2.1, 17); c.lookAt(0, 2.1, 0); }")
r("(i % 10 - 4.5) * 1.35, row ? 0 : 2.35","(i % 10 - 4.5) * .78, row ? 0 : 2.2")
r("document.title = 'ok';","const B = F[0].src.bind; console.warn(JSON.stringify([F[0].src.bind, F[0].src.head, F[0].root.children[0].children.map(q => q.name + q.scale.x)])); document.title = 'ok';")
open(p,'w').write(s)
