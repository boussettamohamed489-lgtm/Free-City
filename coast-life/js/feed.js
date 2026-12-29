// "لمّة": what the town posts about you. Pictures are real frames of the game, taken at the moment it happened.
import { pick, clamp } from './util.js';
const WHO = ['سلمى الزهري', 'أبو ليث', 'كاميرا الشارع', 'نورة ك.', 'يوسف ميكانيكي', 'أخبار الحي', 'هند على الشاطئ', 'سائق الليل', 'رامي سنابل', 'لينا تصوّر', 'عم حسن الكشك', 'طارق فلوق', 'مريم وقطتها', 'شباب الميناء'];
const SAY = {
  chase: ['الشرطة كلها هنا! ماذا فعل هذا الشخص؟', 'صفارات في {z} منذ خمس دقائق، ابقوا في بيوتكم', 'أحدهم يهرب من الشرطة في {z}، والله كأنه فيلم'],
  shot: ['سمعت طلقات في {z} واختبأت خلف سيارة', 'إطلاق نار في {z}. صوّرت وأنا أركض!', 'ابتعدوا عن {z} الآن'],
  boom: ['انفجار هزّ زجاج بيتي في {z}!', 'سيارة انفجرت أمامي. أنا بخير، سيارتي لا', 'هل شعرتم بهذا؟ {z} كلها دخان'],
  fast: ['مرّ من جنبي كالصاروخ في {z}', 'من هذا المجنون؟ {n} كم في الساعة وسط المدينة', 'رخصته من أين يا جماعة؟ {n} كم/س'],
  air: ['سيارة طارت فوق رأسي! أقسم بالله طارت', 'هذه السيارة قضت في الهواء وقتًا أطول من رحلتي الأخيرة'],
  race: ['فاز بالسباق والجمهور كله واقف!', 'هذا السائق ليس طبيعيًا. فوز نظيف'],
  dance: ['رقص في وسط {z} ولا يهمه أحد. أحببته', 'مزاجي اليوم مثل هذا الشخص تمامًا'],
  dead: ['سقط أمامنا في {z}. أتمنى أن يكون بخير', 'الإسعاف وصل متأخرًا كالعادة'],
  ok: ['يقولون إن الذي خلف أحداث اليوم ما زال طليقًا', 'اسمه صار على كل لسان في {z}'],
  sun: ['غروب اليوم في {z} لا يُفوَّت', 'هذه المدينة جميلة رغم كل شيء'], rain: ['مطر في {z} وأنا بلا مظلة، طبعًا', 'رائحة المطر على الأسفلت أجمل شيء اليوم'], night: ['أضواء {z} في الليل قصة أخرى', 'لا أحد ينام في {z}'], day: ['صباح الخير من {z}', 'زحمة {z} المعتادة، والشمس قوية اليوم'] };
const cv = document.createElement('canvas'); cv.width = 352; cv.height = 198; const cx = cv.getContext('2d'); let want = null, last = -99, seen = {};
export const feed = { list: [], fresh: 0, fans: 12,
  /** Ask for a post; the picture is taken from the next drawn frame */
  post(k, now, o = {}) { if (want || now - last < (o.now ? 5 : 22) || now - (seen[k] ?? -99) < 70) return; last = now; seen[k] = now; want = { k, o, at: now + (o.wait || 0) }; },
  /** Called straight after drawing, while the frame is still there */
  snap(gl, now, zone, clock) { const w = want; if (!w || now < w.at) return; want = null; const W = gl.width, H = gl.height, r = Math.min(W / 352, H / 198); let img = ''; try { cx.drawImage(gl, (W - 352 * r) / 2, (H - 198 * r) / 2, 352 * r, 198 * r, 0, 0, 352, 198); img = cv.toDataURL('image/jpeg', .72); } catch { } const hot = { chase: 9, boom: 8, race: 7, air: 7, shot: 5, fast: 4, dance: 3 }[w.k] || 1.4; this.list.unshift({ who: pick(WHO), txt: pick(SAY[w.k]).replace('{z}', zone || 'المدينة').replace('{n}', w.o.n || ''), img, clock, t: now, top: Math.round((40 + Math.random() * 160) * hot), me: hot > 2, own: w.k === 'own' }); if (this.list.length > 16) this.list.pop(); if (hot > 2) this.fans += Math.round(hot * (3 + Math.random() * 9)); this.fresh++; this.onpost?.(this.list[0]); },
  likes(p, now) { return Math.max(1, Math.round(p.top * (1 - Math.exp(-(now - p.t) / 90)))); },
  fill(B, now) { this.fresh = 0; const f = document.createElement('p'); f.className = 'fans'; f.textContent = `يتحدث عنك ${this.fans.toLocaleString('en')} شخصًا في المدينة`; B.append(f); if (!this.list.length) { const e = document.createElement('p'); e.className = 'fans'; e.textContent = 'لا منشورات بعد. اخرج وافعل شيئًا يستحق التصوير.'; B.append(e); }
    for (const p of this.list) { const a = document.createElement('article'), h = document.createElement('b'), t = document.createElement('p'), b = document.createElement('button'), n = document.createElement('small'); h.textContent = p.who; n.textContent = p.clock; h.append(n); t.textContent = p.txt; a.append(h, t); if (p.img) { const i = new Image(); i.src = p.img; i.alt = ''; a.append(i); } const L = () => { b.textContent = (p.liked ? '♥ ' : '♡ ') + (this.likes(p, now) + (p.liked ? 1 : 0)).toLocaleString('en'); b.classList.toggle('on', !!p.liked); }; b.onclick = () => { p.liked = !p.liked; L(); }; L(); a.append(b); B.append(a); } } };
