// الأصدقاء بالرقم: كل لاعب له رقم من 9 خانات، والأجهزة تتكلم مع بعض مباشرة (PeerJS) بلا خادم خاص
// ما نرد إلا على الأصدقاء، والغريب يقدر على شي واحد: يرسل طلب صداقة
'use strict';
const ADMIN = (() => { try { return !!window.AshApp?.admin?.(); } catch { return false; } })();
const FR = {
  PRE: 'airwar1-', MAX: 50, GONE: 40000, on: !window.claude && (!!window.AshApp || !!window.AIRWAR_PEER || !window.AIRWAR_WS), con: new Map(), st: new Map(), seen: new Map(), peer: null, inv: null, room: '', onchange() { }, oninvite() { }, name: () => '',
  load() {
    let s; try { s = JSON.parse(localStorage.getItem('ash_fr') || 'null'); } catch { } const L = a => (Array.isArray(a) ? a : []).filter(q => q && /^\d{9}$/.test(q.i)).map(q => ({ i: q.i, n: this.clean(q.n) }));
    this.S = { id: /^[1-9]\d{8}$/.test(s?.id) ? s.id : String(1e8 + crypto.getRandomValues(new Uint32Array(1))[0] % 9e8), fr: L(s?.fr), out: L(s?.out), in: L(s?.in), no: (Array.isArray(s?.no) ? s.no : []).filter(i => /^\d{9}$/.test(i)) }; this.save();
  },
  save() { try { localStorage.setItem('ash_fr', JSON.stringify(this.S)); } catch { } }, done() { this.save(); this.onchange(); },
  clean: n => String(n ?? '').replace(/[\u0000-\u001f<>\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 14), room9: r => /^(coop|pvp)-\d{9}$/.test(r) ? r : '',
  get id() { return this.S.id; }, get live() { return !!this.peer?.open; }, is(i) { return this.S.fr.some(q => q.i == i); }, drop(l, i) { this.S[l] = this.S[l].filter(q => (q.i || q) != i); },
  hi(t) { return { t: t || 'hi', n: this.name(), r: this.room }; }, tell(c, m) { try { if (c?.open) c.send(m); } catch { } }, up(i) { return !!this.con.get(i)?.open && this.st.has(i); },
  join(i, n) { for (const l of ['out', 'in', 'no']) this.drop(l, i); if (!this.is(i) && this.S.fr.length < this.MAX) this.S.fr.push({ i, n: this.clean(n) }); },
  // ذهب من صاحب اللعبة، بتوقيعه. الباقي ما يقدرون يزورونه
  oncoin() { }, ack: new Map(),
  async coin(i, c, m) { if (m.t == 'gok') { this.ack.get(m.k)?.(m.r); return; } const n = await WAL.take(this.id, m); this.tell(c, { t: 'gok', k: m.k, r: n ? 1 : 0 }); if (n > 0) this.oncoin(n); },
  async give(i, n) { // ترجع سطر يقرأه صاحب اللعبة
    if (!/^\d{9}$/.test(i)) return 'الرقم لازم يكون 9 خانات'; if (!(n > 0)) return 'اكتب كم ذهب'; if (i == this.id) { WAL.add(n); return 'انضاف الذهب لك'; } if (!window.AshApp?.sign) return 'الإرسال يحتاج تطبيق الآدمن الجديد'; if (!this.live) return 'غير متصل بالإنترنت. جرّب بعد شوي';
    let c = this.con.get(i); if (!c?.open) { this.wire(this.peer.connect(this.PRE + 'u-' + i, { reliable: true, serialization: 'json' })); for (let k = 0; k < 40 && !(c = this.con.get(i))?.open; k++) await new Promise(r => setTimeout(r, 250)); if (!c?.open) return 'اللاعب مو فاتح اللعبة الحين. خله يفتحها وأرسل مرة ثانية'; }
    const k = Date.now().toString(36) + Math.random().toString(36).slice(2, 10), s = await window.AshApp.sign(WAL.text(i, n, k)), r = await new Promise(ok => { this.ack.set(k, ok); setTimeout(() => ok(-1), 9000); for (const w of [0, 2500, 5000]) setTimeout(() => this.ack.has(k) && this.tell(c, { t: 'gold', a: n, k, s }), w); }); this.ack.delete(k); return r > 0 ? 'وصل ' + WAL.fmt(n) + ' ذهب للاعب' : r < 0 ? 'ما وصل رد من اللاعب. لازم تكون لعبته محدّثة' : 'رفضته لعبة اللاعب';
  },
  got(i, c, m) {
    this.seen.set(i, Date.now()); if (!m || typeof m != 'object' || JSON.stringify(m).length > 400) return; const n = this.clean(m.n), f = this.S.fr.find(q => q.i == i), r = this.room9(m.r), S = this.S;
    if (m.t == 'gold' || m.t == 'gok') return this.coin(i, c, m);
    if (m.t == 'add') { if (f) return this.tell(c, this.hi('ok')); if (S.out.some(q => q.i == i)) { this.join(i, n); this.st.set(i, r); this.tell(c, this.hi('ok')); return this.done(); } if (S.no.includes(i) || S.in.length >= 20) return c.close(); if (!S.in.some(q => q.i == i)) { S.in.push({ i, n }); this.done(); } return; }
    if (m.t == 'ok' && S.out.some(q => q.i == i)) { this.join(i, n); this.st.set(i, r); this.tell(c, this.hi()); return this.done(); }
    if (!f) { if (!S.in.some(q => q.i == i) && !S.out.some(q => q.i == i)) c.close(); return; }
    if (m.t == 'hi' || m.t == 'ok') { const was = this.st.get(i); this.st.set(i, r); if (f.n != n) { f.n = n; this.save(); this.onchange(); } else if (was !== r) this.onchange(); if (was === undefined) this.tell(c, this.hi()); }
    else if (m.t == 'inv' && r) { this.inv = { i, n: f.n || i, r, at: Date.now() }; this.oninvite(this.inv); } else if (m.t == 'del') { this.drop('fr', i); this.st.delete(i); c.close(); this.done(); }
  },
  wire(c) {
    const P = this.PRE + 'u-', i = String(c.peer).slice(P.length); if (!String(c.peer).startsWith(P) || !/^\d{9}$/.test(i) || this.con.size > 60) return c.close();
    c.on('open', () => { const o = this.con.get(i); if (o && o !== c) o.close(); this.con.set(i, c); this.seen.set(i, Date.now()); if (this.is(i)) this.tell(c, this.hi()); else if (this.S.out.some(q => q.i == i)) this.tell(c, this.hi('add')); });
    c.on('data', m => this.got(i, c, m)); const bye = () => { if (this.con.get(i) === c) { this.con.delete(i); if (this.st.delete(i)) this.onchange(); } }; c.on('close', bye); c.on('error', bye);
  },
  // من كل صديقين، صاحب الرقم الأصغر هو اللي يتصل
  sweep() {
    for (const [i, c] of this.con) if (Date.now() - (this.seen.get(i) || 0) > this.GONE) { this.con.delete(i); c.close(); if (this.st.delete(i)) this.onchange(); } else if (this.is(i)) this.tell(c, this.hi());
    if (!this.live) return; for (const { i } of [...this.S.fr.filter(q => this.id < q.i), ...this.S.out]) if (!this.con.get(i)?.open) this.wire(this.peer.connect(this.PRE + 'u-' + i, { reliable: true, serialization: 'json' }));
  },
  lib() { return this.js ||= new Promise((ok, no) => { if (window.Peer) return ok(); const s = document.createElement('script'); s.src = 'peerjs.js'; s.onload = ok; s.onerror = () => { this.js = null; no(Error('peerjs')); }; document.head.append(s); }); },
  opt: () => window.AIRWAR_PEER || { debug: 0 },
  async start() {
    if (!this.on || this.go) return; this.go = 1; try { await this.lib(); } catch { this.go = 0; return; }
    const open = () => {
      const p = this.peer = new Peer(this.PRE + 'u-' + this.id, this.opt()), again = t => setTimeout(() => { if (this.peer === p) { p.destroy(); open(); } }, t); p.on('open', () => { this.onchange(); this.sweep(); }); p.on('connection', c => this.wire(c));
      p.on('disconnected', () => { this.onchange(); setTimeout(() => { if (this.peer === p && !p.destroyed) try { p.reconnect(); } catch { } }, 4000); }); p.on('error', e => { if (e.type != 'peer-unavailable' && !p.open) again(15000); });
    }; open(); setInterval(() => this.sweep(), 15000);
  },
  add(i) { // ترجع سطر يقرأه اللاعب
    i = String(i).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632).replace(/\D/g, ''); const S = this.S; if (!/^\d{9}$/.test(i)) return 'الرقم لازم يكون 9 خانات'; if (i == this.id) return 'هذا رقمك أنت'; if (this.is(i)) return 'موجود عندك في القائمة'; if (S.in.some(q => q.i == i)) { this.yes(i); return 'صرتوا أصدقاء'; }
    if (S.fr.length >= this.MAX || S.out.length >= 20) return 'القائمة ممتلئة'; if (!S.out.some(q => q.i == i)) S.out.push({ i, n: '' }); this.drop('no', i); this.done(); const c = this.con.get(i); c?.open ? this.tell(c, this.hi('add')) : this.sweep(); return 'أرسلنا الطلب. يوصله لما يفتح اللعبة وأنت فاتحها.';
  },
  yes(i) { const q = this.S.in.find(q => q.i == i); if (!q) return; this.join(i, q.n); const c = this.con.get(i); if (c?.open) { this.st.set(i, ''); this.tell(c, this.hi('ok')); } this.done(); this.sweep(); },
  no(i) { this.drop('in', i); this.S.no = [i, ...this.S.no.filter(x => x != i)].slice(0, 60); this.con.get(i)?.close(); this.done(); },
  cut(i) { const c = this.con.get(i); if (c?.open) { this.tell(c, { t: 'del' }); setTimeout(() => c.close(), 300); } this.drop('fr', i); this.drop('out', i); this.st.delete(i); this.done(); },
  call(i) { const c = this.con.get(i); if (!c?.open || !this.room) return false; this.tell(c, this.hi('inv')); return true; },
  at(r) { this.room = this.room9(r); for (const [i, c] of this.con) if (this.is(i)) this.tell(c, this.hi()); }
};
FR.load();

// غرفة بين الأجهزة: أول من يدخل يأخذ مفتاح الغرفة ويمرر للباقين، وإذا طلع يأخذ مكانه غيره
class PeerRoom {
  constructor(key, net) { this.key = FR.PRE + 'r-' + key; this.net = net; this.con = new Map(); this.last = new Map(); this.off = false; }
  open(id) { return new Promise((ok, no) => { const p = id ? new Peer(id, FR.opt()) : new Peer(FR.opt()), w = setTimeout(() => { p.destroy(); no(Error('late')); }, 14000); p.on('open', () => { clearTimeout(w); ok(p); }); p.on('error', e => { clearTimeout(w); if (!p.open) { p.destroy(); no(e); } }); p.on('disconnected', () => setTimeout(() => { if (!this.off && !p.destroyed) try { p.reconnect(); } catch { } }, 1500)); }); }
  async join() { for (let i = 0; ; i++) { if (this.off) throw Error('off'); try { return this.host(await this.open(this.key)); } catch (e) { if (e?.type != 'unavailable-id') throw e; } try { return await this.guest(); } catch (e) { this.peer?.destroy(); if (i > 3) throw e; await new Promise(r => setTimeout(r, 900 + Math.random() * 900)); } } }
  put(m) { return JSON.stringify(m); }
  ok(c) { return c.open && !(c.dataChannel?.bufferedAmount > 60000); }
  host(p) {
    if (this.off) { p.destroy(); throw Error('off'); } this.peer = p; this.isHost = true; const N = this.net; N.id = 'h' + Math.random().toString(36).slice(2, 12);
    p.on('connection', c => {
      const id = 'p' + String(c.peer).replace(/\W/g, '').slice(-12); if (this.con.size >= 7) { c.on('open', () => { c.send({ full: 1 }); setTimeout(() => c.close(), 400); }); return; } let bud = 45, t = setInterval(() => bud = 45, 1000);
      c.on('open', () => { this.con.set(id, c); c.send({ id }); for (const [k, s] of [[N.id, this.mine], ...this.last]) if (s && k != id) c.send({ p: k, s }); });
      c.on('data', s => { if (bud-- <= 0 || !s || typeof s != 'object' || Array.isArray(s) || JSON.stringify(s).length > 8192) return; this.last.set(id, s); N.P.set(id, { s, at: Date.now() }); for (const [k, o] of this.con) if (k != id && this.ok(o)) o.send({ p: id, s }); });
      const bye = () => { clearInterval(t); if (this.con.get(id) !== c) return; this.con.delete(id); this.last.delete(id); N.P.delete(id); for (const o of this.con.values()) if (o.open) o.send({ left: id }); }; c.on('close', bye); c.on('error', bye);
    });
  }
  async guest() {
    const p = this.peer = await this.open(), N = this.net; this.isHost = false; if (this.off) { p.destroy(); throw Error('off'); }
    await new Promise((ok, no) => {
      const w = setTimeout(() => no(Error('late')), 12000), c = this.link = p.connect(this.key, { reliable: true, serialization: 'json' }); let inn = false; p.on('error', e => { clearTimeout(w); no(e); });
      c.on('data', m => { if (!m || typeof m != 'object') return; if (m.full) { clearTimeout(w); return no(Error('full')); } if (m.id) { N.id = String(m.id); inn = true; clearTimeout(w); ok(); } else if (m.left) N.P.delete(m.left); else if (typeof m.p == 'string' && m.p != N.id && m.s) N.P.set(m.p, { s: m.s, at: Date.now() }); });
      const bye = () => { clearTimeout(w); if (inn) this.again(p); else no(Error('closed')); }; c.on('close', bye); c.on('error', bye);
    });
  }
  // انقطع المستضيف: نرجع لنفس الغرفة وأول واحد يوصل يستضيف
  async again(p) { if (this.off || this.re || p !== this.peer) return; this.re = 1; p.destroy(); this.net.P.clear(); this.net.id = null; try { await new Promise(r => setTimeout(r, 300 + Math.random() * 1500)); await this.join(); this.net.lost = false; } catch { if (!this.off) this.net.lost = true; } this.re = 0; }
  send(s) { this.mine = s; if (this.isHost) { for (const c of this.con.values()) if (this.ok(c)) c.send({ p: this.net.id, s }); } else if (this.link && this.ok(this.link)) this.link.send(s); }
  leave() { this.off = true; this.peer?.destroy(); }
}
