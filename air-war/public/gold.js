// الذهب: محفظة اللاعب، أسعار الطائرات القوية، ولوحة صاحب اللعبة
'use strict';
const PRICE = { tsar: 2000000, b21: 1000000, x77: 400000, f22x: 250000, f15x: 200000, f22: 150000, j25: 120000, j20: 110000, f35: 100000, su57: 80000, rafale: 70000 };
const WAL = {
  WIN: 10000, MAX: 999999999, g: 0, own: [], used: [], onchange() { },
  // المفتاح العام لصاحب اللعبة. السري داخل تطبيق الآدمن فقط، فما يقدر أحد غيره يرسل ذهب
  PUB: 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE+5iZfSuxjYRAk0B2iba8F84AmuoTOJY7mpsxy/yWFqriBJhbCXF6MOsZQba+msDlZuyXkDSZvi91k3Pf8DF37w==',
  load() { let s; try { s = JSON.parse(localStorage.getItem('ash_wal') || 'null'); } catch { } this.g = clamp(Math.floor(+s?.g || 0), 0, this.MAX); this.own = (Array.isArray(s?.o) ? s.o : []).filter(k => Object.hasOwn(PRICE, k)); this.used = Array.isArray(s?.u) ? s.u.map(String).slice(-300) : []; },
  save() { try { localStorage.setItem('ash_wal', JSON.stringify({ g: this.g, o: this.own, u: this.used })); } catch { } this.onchange(); },
  has(k) { return !PRICE[k] || this.own.includes(k); },
  add(n) { this.g = clamp(this.g + Math.floor(+n || 0), 0, this.MAX); this.save(); },
  buy(k) { if (this.has(k)) return true; if (this.g < PRICE[k]) return false; this.g -= PRICE[k]; this.own.push(k); this.save(); return true; },
  fmt: n => '\u2066' + Math.floor(n).toLocaleString('en') + '\u2069',
  num(s) { return +String(s).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632).replace(/\D/g, '').slice(0, 9) || 0; },
  text: (id, n, k) => 'gold|' + id + '|' + n + '|' + k,
  // استلام ذهب من صاحب اللعبة: التوقيع لازم يكون صحيح، لهذا الرقم فقط، ومرة وحدة
  async take(id, m) {
    const n = m.a, k = String(m.k), b = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (!Number.isInteger(n) || n < 1 || n > this.MAX || !/^[a-z0-9]{8,24}$/.test(k)) return 0; if (this.used.includes(k)) return -1;
    try { this.key ||= await crypto.subtle.importKey('spki', b(this.PUB), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, this.key, b(String(m.s)), new TextEncoder().encode(this.text(id, n, k)))) return 0; } catch { return 0; }
    if (this.used.includes(k)) return -1; this.used.push(k); if (this.used.length > 300) this.used.shift(); this.add(n); return n;
  }
};
WAL.load();
