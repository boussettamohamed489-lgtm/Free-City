import { heightAt, CITY, AIR, PORT } from './map.js';
import { clamp } from './util.js';
// Axis-aligned boxes in a spatial hash, plus the height field.
const C = 8, OFF = 170, W = 340, grid = new Map(), B = []; let stamp = 0; const seen = [];
export const boxes = B;
export function addBox(x0, y0, z0, x1, y1, z1, tag) {
  const b = { x0, y0, z0, x1, y1, z1, tag, off: false }, id = B.push(b) - 1; seen.push(0);
  for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) for (let j = Math.floor(z0 / C); j <= Math.floor(z1 / C); j++) { const k = (i + OFF) * W + j + OFF; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(id); }
  return b;
}
export function near(x, z, r, fn) {
  stamp++;
  for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) {
    const l = grid.get((i + OFF) * W + j + OFF); if (l) for (const id of l) if (seen[id] !== stamp) { seen[id] = stamp; if (!B[id].off) fn(B[id]); }
  }
}
export function groundAt(x, z, y, r = .2, step = .55) {
  let g = heightAt(x, z);
  near(x, z, r, b => { const t = b.sl ? b.sl(x, z) : b.y1; if (t > g && t <= y + step && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) g = t; });
  return g;
}
export function collide(p, r, h, step = .5) {
  let hit = false;
  near(p.x, p.z, r, b => {
    if ((b.sl ? b.sl(clamp(p.x, b.x0, b.x1), clamp(p.z, b.z0, b.z1)) : b.y1) <= p.y + step || b.y0 >= p.y + h) return;
    const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1); let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
    if (d2 >= r * r) return; hit = true;
    if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
    else { const l = p.x - b.x0, R = b.x1 - p.x, t = p.z - b.z0, u = b.z1 - p.z, m = Math.min(l, R, t, u); if (m === l) p.x = b.x0 - r; else if (m === R) p.x = b.x1 + r; else if (m === t) p.z = b.z0 - r; else p.z = b.z1 + r; }
  });
  return hit;
}
export function ceilingAt(p, r, h) { let c = 1e9; near(p.x, p.z, r, b => { if (b.y0 >= p.y + h * .7 && p.x > b.x0 - r * .7 && p.x < b.x1 + r * .7 && p.z > b.z0 - r * .7 && p.z < b.z1 + r * .7) c = Math.min(c, b.y0); }); return c; }
const res = { t: 0, nx: 0, ny: 1, nz: 0, kind: null };
// Nearest hit against world geometry. Returns a shared object: copy it if you keep it.
export function raycast(ox, oy, oz, dx, dy, dz, max) {
  let best = max, kind = null, nx = 0, ny = 1, nz = 0; stamp++;
  const ix = dx ? 1 / dx : 1e12, iy = dy ? 1 / dy : 1e12, iz = dz ? 1 / dz : 1e12;
  let i = Math.floor(ox / C), j = Math.floor(oz / C); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1;
  let tx = ((i + (dx > 0 ? 1 : 0)) * C - ox) * ix, tz = ((j + (dz > 0 ? 1 : 0)) * C - oz) * iz; const ddx = Math.abs(C * ix), ddz = Math.abs(C * iz); let t = 0;
  while (t <= best) {
    const l = grid.get((i + OFF) * W + j + OFF);
    if (l) for (const id of l) {
      if (seen[id] === stamp) continue; seen[id] = stamp; const b = B[id]; if (b.off) continue;
      const ax = (b.x0 - ox) * ix, bx = (b.x1 - ox) * ix, ay = (b.y0 - oy) * iy, by = (b.y1 - oy) * iy, az = (b.z0 - oz) * iz, bz = (b.z1 - oz) * iz;
      const nX = Math.min(ax, bx), nY = Math.min(ay, by), nZ = Math.min(az, bz), n = Math.max(nX, nY, nZ), f = Math.min(Math.max(ax, bx), Math.max(ay, by), Math.max(az, bz));
      if (n > f || n < 0 && !b.sl || n >= best) continue;
      if (b.sl) { const a = Math.max(0, n), e = Math.min(f, best); let q = -1; for (let k = 0; k <= 10; k++) { const s = a + (e - a) * k / 10; if (oy + dy * s < b.sl(ox + dx * s, oz + dz * s)) { q = s; break; } } if (q < 0) continue; best = q; kind = b.tag; nx = nz = 0; ny = 1; continue; }
      best = n; kind = b.tag || 'stone'; nx = ny = nz = 0; if (n === nX) nx = -si; else if (n === nY) ny = dy > 0 ? -1 : 1; else nz = -sj;
    }
    if (tx < tz) { t = tx; tx += ddx; i += si; } else { t = tz; tz += ddz; j += sj; }
    if (Math.abs(i) > 165 || Math.abs(j) > 165) break;
  }
  let pt = 0;
  // Inside the flat city a plane answers at once
  for (let s = 1; pt < best; s = Math.min(s * 1.06, 4)) {
    const q = Math.min(pt + s, best), y = oy + dy * q; if (y > 95 && dy >= 0) break;
    if (y < heightAt(ox + dx * q, oz + dz * q)) {
      let a = pt, b = q; for (let k = 0; k < 7; k++) { const m = (a + b) / 2; if (oy + dy * m < heightAt(ox + dx * m, oz + dz * m)) b = m; else a = m; }
      best = b; const X = ox + dx * b, Z = oz + dz * b; kind = heightAt(X, Z) >= 0 && X < CITY.x1 && X > PORT.x0 - 12 && Z > AIR.z0 && Z < PORT.z && (Z < CITY.z1 || X < PORT.x1) && (Z > CITY.z0 || X > AIR.x0 && X < AIR.x1) ? 'road' : 'sand'; nx = heightAt(X - .5, Z) - heightAt(X + .5, Z); nz = heightAt(X, Z - .5) - heightAt(X, Z + .5); const L = Math.hypot(nx, 1, nz); nx /= L; ny = 1 / L; nz /= L; break;
    }
    pt = q;
  }
  if (!kind) return null;
  res.t = best; res.kind = kind; res.nx = nx; res.ny = ny; res.nz = nz; return res;
}
/** Smoke clouds that nobody sees through: { x, y, z, r } */
export const haze = [];
export function los(a, b) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1; for (const h of haze) { const t = Math.max(0, Math.min(1, ((h.x - a.x) * dx + (h.y - a.y) * dy + (h.z - a.z) * dz) / (d * d))); if (Math.hypot(a.x + dx * t - h.x, a.y + dy * t - h.y, a.z + dz * t - h.z) < h.r * .8) return false; } return !raycast(a.x, a.y, a.z, dx / d, dy / d, dz / d, d - .3); }

