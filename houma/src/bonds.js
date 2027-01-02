// What people think of you: your mother, your friends, the neighbourhood and the police. It goes up and down with what you do, and it changes how they treat you.
import { el, $, clamp } from './util.js';
export const WHO = { mmi: ['مّك', '#c9862a', 60], men: ['الصحاب', '#1463ff', 50], hood: ['ولاد الحومة', '#0f7a55', 50], cop: ['البوليس', '#56709a', 50] };
const say = v => v < 20 ? 'مقطوعة' : v < 40 ? 'ناقصة' : v < 60 ? 'عادية' : v < 80 ? 'مزيانة' : 'واعرة';
export class Bonds {
  constructor(S, save, open) { this.S = S; this.save = save; const r = S.rel = S.rel && typeof S.rel === 'object' ? S.rel : {}; for (const k in WHO) if (!isFinite(r[k])) r[k] = WHO[k][2]; this.last = {}; this.box = $('rel'); this.box.onclick = open; this.rows = {}; for (const k in WHO) { const i = el('i'), b = el('b'), e = el('div', {}, el('span', { textContent: WHO[k][0] }), el('u', {}, i), b); i.style.background = WHO[k][1]; this.rows[k] = [e, i, b]; this.box.append(e); } }
  get(k) { return this.S.rel[k]; }
  /** gap: how many seconds until the same thing counts again. */
  add(k, n, gap = 0, why = k) { const t = performance.now() / 1000; if (gap && t - (this.last[why] ?? -1e9) < gap) return; this.last[why] = t; const a = this.S.rel[k], b = clamp(a + n, 0, 100); if (a === b) return; this.S.rel[k] = b; this.save(); this.show(k, n); }
  show(k, n) { for (const j in WHO) { const [e, i, b] = this.rows[j], v = this.S.rel[j]; i.style.width = v + '%'; if (j === k) { b.textContent = n > 0 ? '▲' : '▼'; e.className = n > 0 ? 'up' : 'dn'; } else if (!this.box.classList.contains('on')) { b.textContent = ''; e.className = ''; } } this.box.classList.add('on'); clearTimeout(this.t); this.t = setTimeout(() => this.box.classList.remove('on'), 3600); }
  /** The page in the phone. */
  page() { const T = { mmi: 'هضر معاها فالدار وسالي القصة. إلا كانت مزيانة كتعطيك 50 درهم فالنهار.', men: 'كتطلع ملي كتسالي المهام ديال القصة معاهم.', hood: 'هضر مع الناس. إلا كانت مزيانة كيسدّو عينيهم عليك شي مرات، وإلا نقصات كلشي كيعيّط للبوليس.', cop: 'كتنقص ملي كيقلّبو عليك. إلا نقصات بزاف كيجيو أكثر.' }; return Object.keys(WHO).map(k => { const v = Math.round(this.S.rel[k]), i = el('i'); i.style.cssText = `width:${v}%;background:${WHO[k][1]}`; return el('div', { className: 'bond' }, el('p', {}, el('b', { textContent: WHO[k][0] }), el('span', { textContent: `${say(v)} · ${v}` })), el('u', {}, i), el('small', { textContent: T[k] })); }); }
}
