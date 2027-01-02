// Gangs: anybody may start one or join one with its ID. Weapons only touch people of another gang, never your own.
// There is no server that keeps the members: every phone of the gang keeps the list, and whoever is in the game hands it on.
const PRE = 'grand-auto-maroc-1-g-', AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', KEY = 'houma_g', CAP = 2000, txt = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
const sum = s => { let h = 7; for (const c of s) h = (h * 31 + AB.indexOf(c) + 1) % 1021; return AB[h % 32]; }, rnd = (n, a = AB) => [...crypto.getRandomValues(new Uint8Array(n))].map(v => a[v % a.length]).join('');
/** An ID has eight signs; the last one shows a typing mistake. */
export const okGang = v => typeof v === 'string' && /^[A-HJ-NP-Z2-9]{8}$/.test(v) && sum(v.slice(0, 7)) === v[7];
export const gangId = v => okGang(v) ? v : '', gangName = v => txt(v, 16);
/** What one blow or one bullet takes from a player, by weapon. */
export const DMG = [7, 16, 22, 13, 17, 22, 60, 24, 28, 34, 9, 44, 14, 85];
export class Gangs {
  /** ev: 'name' and 'list' when something new is known. */
  constructor(S, save, ev) { this.S = S; this.save = save; this.ev = ev; const g = S.gang; S.gang = g && okGang(g.id) ? { id: g.id, n: gangName(g.n), own: g.own ? 1 : 0 } : null; if (!/^[a-z0-9]{10}$/.test(S.gm)) S.gm = rnd(10, 'abcdefghijkmnpqrstuvwxyz23456789'); S.gk = S.gk | 0; this.M = new Map(); try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && S.gang && o.id === S.gang.id) this.merge(o.l); } catch { } }
  get id() { return this.S.gang?.id || ''; } get name() { return this.S.gang?.n || ''; }
  get members() { return [...this.M].filter(([, m]) => !m[2]).map(([i, m]) => ({ i, n: m[0], me: i === this.S.gm })); }
  merge(l) { let c = 0; if (!Array.isArray(l)) return c; const now = Date.now(); for (const e of l.slice(0, 400)) { if (!Array.isArray(e) || !/^[a-z0-9]{10}$/.test(e[0]) || typeof e[2] !== 'number' || !(e[2] > 0 && e[2] < now + 864e5)) continue; const o = this.M.get(e[0]); if (o ? o[1] >= e[2] : this.M.size >= CAP) continue; this.M.set(e[0], [txt(e[1], 16) || 'لعّاب', e[2], e[3] ? 1 : 0]); c++; } return c; }
  keep() { try { localStorage.setItem(KEY, JSON.stringify({ id: this.id, l: this.list() })); } catch { } }
  list() { return [...this.M].map(([i, m]) => [i, m[0], m[1], m[2]]); }
  mine(out = 0) { const o = this.M.get(this.S.gm), n = txt(this.S.name, 16) || 'لعّاب'; if (o && o[0] === n && o[2] === out) return; this.M.set(this.S.gm, [n, Date.now(), out]); this.keep(); }
  enter(id, n, own) { this.stop(); this.M.clear(); this.S.gang = { id, n: gangName(n), own: own ? 1 : 0 }; this.mine(); this.save(); this.ev('name'); this.start(); }
  create(n) { const c = rnd(7); this.enter(c + sum(c), n, 1); }
  /** Asks a member who is in the game now for the name; throws 'none' when nobody is there. */
  find(id) { return this.ask(id, null); }
  join(id, r) { this.enter(id, r?.n || ''); if (r) { for (let i = 0; i < r.l.length; i += 400) this.merge(r.l.slice(i, i + 400)); this.mine(); this.keep(); } }
  async leave() { this.mine(1); const id = this.id, l = this.list().filter(e => e[0] === this.S.gm), n = this.name; this.stop(); this.S.gang = null; this.M.clear(); try { localStorage.removeItem(KEY); } catch { } this.save(); this.ev('name'); this.ask(id, { n, l }).catch(() => 0); }
  /** A name learned from a member met in a room. */
  learn(id, n) { if (id === this.id && !this.name && n) { this.S.gang.n = gangName(n); this.save(); this.ev('name'); } }
  async peer(id) { const { Peer } = await import('peerjs'); return new Promise((y, no) => { const p = id ? new Peer(id, globalThis.houmaPeer) : new Peer(globalThis.houmaPeer), t = setTimeout(() => { p.destroy(); no(new Error('timeout')); }, 12000); p.on('open', () => { clearTimeout(t); y(p); }); p.on('error', e => { if (e.type === 'peer-unavailable') { p.miss?.(); return; } clearTimeout(t); if (!p.open) p.destroy(); no(e); }); }); }
  send(c, n, l) { const k = 100; for (let i = 0; i === 0 || i < l.length; i += k) c.send({ k: 'g', n, l: l.slice(i, i + k), e: i + k >= l.length ? 1 : 0 }); }
  /** Tells the gang's door what we know and hears what it knows. */
  async ask(id, tell) { const p = await this.peer(); try { return await new Promise((y, no) => { const c = p.connect(PRE + id, { reliable: true, serialization: 'json' }), t = setTimeout(() => no(new Error('none')), 9000), r = { n: '', l: [] }; p.miss = () => { clearTimeout(t); no(new Error('none')); }; c.on('open', () => this.send(c, tell?.n || '', tell?.l || [])); c.on('data', m => { if (!m || m.k !== 'g') return; r.n ||= gangName(m.n); if (Array.isArray(m.l) && r.l.length < CAP) r.l.push(...m.l.slice(0, 120)); if (m.e) { clearTimeout(t); y(r); } }); c.on('error', () => { clearTimeout(t); no(new Error('none')); }); }); } finally { setTimeout(() => p.destroy(), 300); } }
  /** One phone of the gang stands at the door and answers; the others ask it now and then. */
  start() { if (this.on || !this.id || !this.S.net) return; this.on = 1; this.turn(); }
  stop() { this.on = 0; this.run = (this.run || 0) + 1; clearTimeout(this.t); this.door?.destroy(); this.door = null; }
  async turn() { const run = this.run, id = this.id, same = () => this.on && run === this.run && id === this.id; this.mine(); try { const p = await this.peer(PRE + id); if (!same()) { p.destroy(); return; } this.door = p; p.on('connection', c => this.guest(c)); p.on('disconnected', () => { if (!p.destroyed) setTimeout(() => { try { p.reconnect(); } catch { } }, 4000); }); p.on('close', () => { if (this.door === p) { this.door = null; if (same()) this.again(run, 20); } }); return; } catch (e) { if (!same()) return; if (e.type !== 'unavailable-id') { this.again(run, 60); return; } } try { const r = await this.ask(id, { n: this.name, l: this.list() }); if (!same()) return; this.got(r.n, r.l); this.again(run, 150); } catch { if (same()) this.again(run, 25); } }
  again(run, s) { clearTimeout(this.t); this.t = setTimeout(() => this.on && run === this.run && this.turn(), s * (800 + Math.random() * 400)); }
  got(n, l) { this.learn(this.id, gangName(n)); let c = 0; for (let i = 0; i < l.length; i += 400) c += this.merge(l.slice(i, i + 400)); if (c) { this.mine(); this.keep(); this.ev('list'); } }
  guest(c) { let n = 0; const L = []; let nm = ''; const t = setTimeout(() => c.close(), 15000); c.on('data', m => { if (!m || m.k !== 'g' || ++n > 24) return; nm ||= gangName(m.n); if (Array.isArray(m.l)) L.push(...m.l.slice(0, 120)); if (m.e) { clearTimeout(t); this.got(nm, L); this.send(c, this.name, this.list()); setTimeout(() => c.close(), 4000); } }); c.on('error', () => clearTimeout(t)); }
}
/** The codes of the gang's own rooms: 18 in each. */
export const gangRooms = id => [...AB].map(k => id + k);
