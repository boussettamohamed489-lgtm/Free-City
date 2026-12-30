// شاشة الطيار: رموز HUD حقيقية + رادار + تحذيرات
'use strict';
const HUD = {
  init(c) { this.c = c; this.x = c.getContext('2d'); this.v = new V3(); },
  size(w, h, d) { this.c.width = w * d; this.c.height = h * d; this.W = w; this.H = h; this.d = d; },
  proj(p, dir) { const v = this.v.copy(p); if (dir) v.multiplyScalar(5000).add(CAM.position); v.applyMatrix4(CAM.matrixWorldInverse); const b = v.z > -1; v.applyMatrix4(CAM.projectionMatrix); return { x: (v.x * .5 + .5) * this.W, y: (-v.y * .5 + .5) * this.H, b }; },
  draw(dt) {
    const x = this.x, W = this.W, H = this.H, m = G.me; x.setTransform(this.d, 0, 0, this.d, 0, 0); x.clearRect(0, 0, W, H); if (G.state != 'play' || !m) return;
    const S = Math.min(1.15, Math.max(.72, H / 720)), g = '#7dffa0', F = (n, w) => { x.font = `${w || 600} ${Math.round(n * S)}px "Share Tech Mono","IBM Plex Sans Arabic",monospace`; }, T = (s, a, b, al, c) => { x.textAlign = al || 'center'; x.fillStyle = c || g; x.fillText(s, a, b); }, LN = (...p) => { x.beginPath(); for (let i = 0; i < p.length; i += 4) { x.moveTo(p[i], p[i + 1]); x.lineTo(p[i + 2], p[i + 3]); } x.stroke(); };
    x.textBaseline = 'middle'; x.lineWidth = 1.6; x.strokeStyle = g; x.shadowColor = 'rgba(0,0,0,.75)'; x.shadowBlur = 3; x.direction = 'ltr';
    if (G.hurt > 0) { const q = x.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, W * .62); q.addColorStop(0, 'rgba(150,10,0,0)'); q.addColorStop(1, `rgba(170,15,0,${G.hurt * 1.2})`); x.fillStyle = q; x.fillRect(0, 0, W, H); }
    G.gfx = (G.gfx || 0) + ((m.gl > 7.4 && !m.dead ? 1 : 0) - (G.gfx || 0)) * dt * .55; if (G.gfx > .03) { const q = x.createRadialGradient(W / 2, H / 2, H * .22, W / 2, H / 2, W * .58); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, `rgba(0,0,0,${G.gfx * .9})`); x.fillStyle = q; x.fillRect(0, 0, W, H); }
    if (!m.dead) {
      const V = m.vel.length(), nose = this.proj(m.fwd, true), fpm = this.proj(t1.copy(m.vel).normalize(), true), cx = nose.x, cy = nose.y, hd = Math.atan2(m.fwd.x, -m.fwd.z), hdg = (hd * 57.3 + 360) % 360;
      // سلم الميل
      x.save(); x.beginPath(); x.rect(cx - 170 * S, cy - 165 * S, 340 * S, 330 * S); x.clip(); F(12);
      for (let p = -90; p <= 90; p += 10) { const a = p / 57.3, L = p == 0 ? 6.5 : 3, pt = (o) => this.proj(t2.set(Math.sin(hd + o / 57.3 / Math.max(.2, Math.cos(a))) * Math.cos(a), Math.sin(a), -Math.cos(hd + o / 57.3 / Math.max(.2, Math.cos(a))) * Math.cos(a)), true), A = pt(-L), B = pt(L); if (A.b || B.b || Math.abs((A.y + B.y) / 2 - cy) > 260 * S) continue; const a1 = pt(-L * .4), b1 = pt(L * .4); x.globalAlpha = .75; x.setLineDash(p < 0 ? [6, 5] : []); LN(A.x, A.y, a1.x, a1.y, b1.x, b1.y, B.x, B.y); if (p) { T(Math.abs(p), A.x - 12 * S, A.y); T(Math.abs(p), B.x + 12 * S, B.y); } }
      x.restore(); x.setLineDash([]);
      LN(cx - 12 * S, cy, cx - 4 * S, cy, cx + 4 * S, cy, cx + 12 * S, cy, cx, cy - 10 * S, cx, cy - 3 * S);
      if (!fpm.b) { const r = 6 * S; x.beginPath(); x.arc(fpm.x, fpm.y, r, 0, 7); x.stroke(); LN(fpm.x - r, fpm.y, fpm.x - r * 2.6, fpm.y, fpm.x + r, fpm.y, fpm.x + r * 2.6, fpm.y, fpm.x, fpm.y - r, fpm.x, fpm.y - r * 2); }
      // السرعة والارتفاع والاتجاه
      const mx = W / 2, my = H * .47, ox = Math.min(W * .24, 290 * S), box = (a, s, l) => { F(20); x.strokeRect(a - 42 * S, my - 14 * S, 84 * S, 28 * S); T(s, a, my + 1); F(11, 500); T(l, a, my - 23 * S); };
      box(mx - ox, Math.round(V * 3.6), 'KM/H'); box(mx + ox, Math.round(m.pos.y), 'ALT M'); F(13);
      T('M ' + (m.mach || 0).toFixed(2), mx - ox, my + 28 * S); T('G ' + m.gl.toFixed(1), mx - ox, my + 45 * S); T('α ' + m.aoa.toFixed(0), mx - ox, my + 62 * S); T('R ' + Math.max(0, Math.round(m.agl || 0)), mx + ox, my + 28 * S); const vs = Math.round(m.vel.y); T('VS ' + (vs > 0 ? '+' : '') + vs, mx + ox, my + 45 * S); T(G.thr > 1 ? 'AB ' + Math.round((G.thr - 1) / .3 * 100) : 'THR ' + Math.round(G.thr * 100), mx + ox, my + 62 * S, 'center', G.thr > 1 ? '#ffb35c' : g);
      const hy = 30 * S; x.save(); x.beginPath(); x.rect(mx - 130 * S, 0, 260 * S, 50 * S); x.clip(); F(12); for (let d = Math.floor(hdg / 5) * 5 - 35; d <= hdg + 40; d += 5) { const a = mx + (d - hdg) * 4.4 * S, D = (d + 360) % 360; LN(a, hy, a, hy + (D % 10 ? 4 : 8) * S); if (D % 30 == 0) T({ 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[D] || D / 10, a, hy - 9 * S); } x.restore(); LN(mx, hy + 11 * S, mx - 5 * S, hy + 18 * S, mx, hy + 11 * S, mx + 5 * S, hy + 18 * S);
      // الأهداف
      const lockN = WPN[G.wpn].lock, edge = (p, c) => { let a = p.x - W / 2, b = p.y - H / 2; if (p.b) { a = -a; b = -b; } const n = Math.atan2(b, a), r = Math.min(W, H) * .36, ex = W / 2 + Math.cos(n) * r, ey = H / 2 + Math.sin(n) * r; x.save(); x.translate(ex, ey); x.rotate(n); x.fillStyle = c; x.beginPath(); x.moveTo(12 * S, 0); x.lineTo(-5 * S, 7 * S); x.lineTo(-5 * S, -7 * S); x.fill(); x.restore(); };
      const mark = (t, foe) => { const p = this.proj(t.pos), R = t.pos.distanceTo(m.pos), L = t === G.lk, c = foe ? '#ff6a4d' : '#6cc4ff'; if (p.b || p.x < 0 || p.x > W || p.y < 0 || p.y > H) { if (L || foe && t.J && R < 7000) edge(p, c); return; } if (t.gnd && !L && R > 5500) return; x.strokeStyle = c; const s = (t.gnd ? 8 : 12) * S; if (t.gnd && !L) { x.globalAlpha = .7; x.beginPath(); x.moveTo(p.x, p.y - s); x.lineTo(p.x + s, p.y); x.lineTo(p.x, p.y + s); x.lineTo(p.x - s, p.y); x.closePath(); x.stroke(); x.globalAlpha = 1; } else x.strokeRect(p.x - s, p.y - s, s * 2, s * 2); F(11, 500);
        if (!t.gnd || L) { x.direction = 'rtl'; T(t.peer || t.gnd ? t.name : t.J.name.split(' ')[0], p.x, p.y - s - 9 * S, 'center', c); x.direction = 'ltr'; T((R / 1000).toFixed(1) + ' km', p.x, p.y + s + 10 * S, 'center', c); if (t.hp < t.max && t.hp > 0) { x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(p.x - 16 * S, p.y + s + 17 * S, 32 * S, 3); x.fillStyle = c; x.fillRect(p.x - 16 * S, p.y + s + 17 * S, 32 * S * t.hp / t.max, 3); } }
        if (L && lockN) { const k = clamp(G.lt / lockN, 0, 1); x.strokeStyle = k >= 1 ? '#ff3b2a' : '#ffd15c'; x.lineWidth = 2.2; const q = (k >= 1 ? 19 : 48 - k * 26) * S; x.beginPath(); x.arc(p.x, p.y, q, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); x.stroke(); if (k >= 1) { F(13, 700); T('SHOOT', p.x, p.y - q - 20 * S, 'center', '#ff5a45'); } x.lineWidth = 1.6; }
        if (L && t.J && m.J.gun && R < 1700) { const tf = R / 1030, a = this.proj(t1.copy(t.pos).addScaledVector(t.vel, tf).addScaledVector(m.vel, -tf).setY(t.pos.y + (t.vel.y - m.vel.y) * tf + 4.9 * tf * tf)); if (!a.b) { x.strokeStyle = '#ffd15c'; x.beginPath(); x.arc(a.x, a.y, 9 * S, 0, 7); x.stroke(); LN(p.x, p.y, a.x, a.y); x.fillStyle = '#ffd15c'; x.fillRect(a.x - 1.5, a.y - 1.5, 3, 3); } } x.strokeStyle = g; };
      for (const t of G.grd) t.dead || mark(t, true); for (const j of G.jets.values()) if (j !== m && !j.dead) mark(j, G.hostile(m, j));
      if (G.wpn == 'bomb' && !m.ground) { const p = G.impact(); if (p) { const a = this.proj(p); if (!a.b) { x.beginPath(); x.arc(a.x, a.y, 15 * S, 0, 7); x.moveTo(a.x + 2, a.y); x.arc(a.x, a.y, 2, 0, 7); x.stroke(); if (!fpm.b) LN(fpm.x, fpm.y + 6 * S, a.x, a.y - 15 * S); } } }
      if (G.threat) { const p = this.proj(G.threat.p); edge(p, '#ff3b2a'); if (Math.sin(G.t * 16) > -.3) { x.direction = 'rtl'; F(21, 700); T(G.threat.n + '! ' + (G.threat.d / 1000).toFixed(1) + ' كم. أطلق ' + (G.threat.h ? 'الشعلات' : 'الرقائق'), W / 2, H * .2, 'center', '#ff4a36'); x.direction = 'ltr'; } }
      if (G.pull && Math.sin(G.t * 18) > -.2) { F(28, 700); T('PULL UP', W / 2, H * .66, 'center', '#ff4a36'); LN(); }
      if (G.hitT > 0) { x.strokeStyle = '#fff'; x.lineWidth = 2.5; const a = 6 * S, b = 14 * S; LN(cx - b, cy - b, cx - a, cy - a, cx + b, cy - b, cx + a, cy - a, cx - b, cy + b, cx - a, cy + a, cx + b, cy + b, cx + a, cy + a); }
    }
    this.radar(x, S, m, W, H);
    x.direction = 'rtl'; const M = G.msgs[0]; if (M && M.t > 0) { F(20, 700); x.globalAlpha = Math.min(1, M.t * 2); T(M.s, W / 2, H * .285, 'center', '#fff3df'); x.globalAlpha = 1; }
    F(13, 600); G.feed.forEach((f, i) => { if (f.t > 0) { x.globalAlpha = Math.min(1, f.t); T(f.s, W / 2, H * .285 + (30 + i * 19) * S, 'center', ['#ff8a72', '#ffe0a6', '#a9d8ff'][f.c]); } }); x.globalAlpha = 1;
    if (m.dead) { F(15, 600); T('العودة خلال ' + Math.max(1, Math.ceil(G.respT)), W / 2, H * .36, 'center', '#fff3df'); } x.shadowBlur = 0; x.direction = 'ltr';
  },
  radar(x, S, m, W, H) {
    const r = Math.min(66, H * .15), a = r + 14, b = r + 14, RR = 9000, h = Math.atan2(m.fwd.x, -m.fwd.z), co = Math.cos(h), si = Math.sin(h); x.save(); x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = 'rgba(6,14,10,.62)'; x.fill(); x.lineWidth = 1; x.strokeStyle = 'rgba(125,255,160,.55)'; x.stroke(); x.beginPath(); x.arc(a, b, r * .5, 0, 7); x.moveTo(a, b); x.lineTo(a - r * .7, b - r * .7); x.moveTo(a, b); x.lineTo(a + r * .7, b - r * .7); x.strokeStyle = 'rgba(125,255,160,.22)'; x.stroke();
    const sw = G.t * 2.2 % 6.283; x.beginPath(); x.moveTo(a, b); x.arc(a, b, r, sw, sw + .35); x.fillStyle = 'rgba(125,255,160,.13)'; x.fill(); x.shadowBlur = 0;
    const dot = (p, c, s, q) => { let dx = p.x - m.pos.x, dz = p.z - m.pos.z, u = (dx * co + dz * si) / RR * r, v = (dz * co - dx * si) / RR * r, l = Math.hypot(u, v); if (l > r - 3) { if (!q) return; u *= (r - 3) / l; v *= (r - 3) / l; } x.fillStyle = c; x.fillRect(a + u - s / 2, b + v - s / 2, s, s); };
    for (const g of G.grd) g.dead || dot(g.pos, g.kind == 'sam' || g.kind == 'lsam' ? '#ffb84d' : '#a8744f', g.kind == 'sam' || g.kind == 'lsam' ? 4 : 2.5); dot(WORLD.base, '#e8f2ff', 5, 1); for (const j of G.jets.values()) if (j !== m && !j.dead) dot(j.pos, G.hostile(m, j) ? '#ff4a36' : '#6cc4ff', 5, 1); for (const s of G.msl) dot(s.p, s.t === m ? '#fff' : '#ffd15c', 2.5);
    x.fillStyle = '#7dffa0'; x.beginPath(); x.moveTo(a, b - 5); x.lineTo(a + 4, b + 4); x.lineTo(a - 4, b + 4); x.fill(); x.restore();
  }
};
