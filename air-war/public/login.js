// تسجيل الدخول: نفس حسابات Fire City (بريد، ديسكورد، ضيف). كلمة السر ما تطلع من الجهاز، يطلع خلط لها باتجاه واحد
'use strict';
const ACC = {
  SRV: 'https://script.google.com/macros/s/AKfycbwVfPYM6oUiBSa4tLxv-qCYms-Y_gXFb6v46Qth4RqIrQWzrUobAYXIZDULyNFtwmcNCQ/exec', LIST: 'https://raw.githubusercontent.com/boussettamohamed489-lgtm/Free-City/main/events/server.txt',
  me: null, on: !window.claude && !ADMIN, onchange() { },
  load() { try { const a = JSON.parse(localStorage.getItem('ash_acc') || 'null'); if (a && ['mail', 'discord', 'guest'].includes(a.k)) this.me = a; } catch { } return this.me; },
  save() { try { this.me ? localStorage.setItem('ash_acc', JSON.stringify(this.me)) : localStorage.removeItem('ash_acc'); } catch { } this.onchange(); },
  key() { return 'ash_rec_' + (this.me?.id || 'guest'); },
  rec() { try { return { best: 0, kills: 0, ...JSON.parse(localStorage.getItem(this.key()) || '{}') }; } catch { return { best: 0, kills: 0 }; } },
  add(score, kills) { const r = this.rec(); r.best = Math.max(r.best, score | 0); r.kills += kills | 0; try { localStorage.setItem(this.key(), JSON.stringify(r)); } catch { } this.onchange(); },
  async url() { // عنوان الخادم يتغير أحيانا، فناخذ آخر عنوان من المستودع
    if (window.__srv) return window.__srv; if (this.u) return this.u; const c = new AbortController(), t = setTimeout(() => c.abort(), 6000);
    try { const s = (await (await fetch(this.LIST, { signal: c.signal })).text()).trim(); if (/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(s)) this.u = s; } catch { } finally { clearTimeout(t); } return this.u ||= this.SRV;
  },
  async ask(o) { const c = new AbortController(), t = setTimeout(() => c.abort(), 25000); try { return await (await fetch(await this.url(), { method: 'POST', body: JSON.stringify(o), signal: c.signal })).json(); } catch { return { e: 'net' }; } finally { clearTimeout(t); } },
  async mix(m, p) {
    const e = s => new TextEncoder().encode(s), k = await crypto.subtle.importKey('raw', e(p), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e('fire-city:' + m), iterations: 120000 }, k, 256);
    return btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
};
{
  const $ = i => document.getElementById(i), PG = { new: ['إنشاء حساب', 'أرسل الرمز', 'لدي حساب', 'in'], in: ['تسجيل الدخول', 'ادخل', 'نسيت كلمة السر', 'fgt'], fgt: ['نسيت كلمة السر', 'أرسل الرمز', 'رجوع', 'in'], code: ['أدخل الرمز', 'تأكيد', 'أعد إرسال الرمز', ''] };
  const ERR = { mail: 'اكتب بريدك كاملا، مثل name@gmail.com', pass: 'كلمة السر قصيرة', name: 'اكتب اسما من حرفين على الأقل', used: 'هذا البريد له حساب. اضغط «لدي حساب».', wait: 'انتظر دقيقة ثم اطلب رمزا جديدا', quota: 'انرسلت رموز كثيرة اليوم. جرّب بكرة أو ادخل بديسكورد.', code: 'الرمز غير صحيح', old: 'انتهى هذا الرمز. اطلب رمزا جديدا.', wrong: 'البريد أو كلمة السر غير صحيحة', many: 'محاولات كثيرة. انتظر 15 دقيقة.', net: 'ما قدرنا نوصل للخادم. تأكد من الإنترنت.', busy: 'الخادم مشغول. جرّب بعد قليل.', login: 'انتهى الدخول. حاول مرة ثانية.' };
  const WHY = { cancel: 'ألغيت الدخول بديسكورد', net: 'تعذر الاتصال بديسكورد. تأكد من الإنترنت.', setup: 'ديسكورد رفض الدخول. حاول بعد قليل.', state: 'انتهت المحاولة. اضغط زر ديسكورد مرة ثانية.' };
  let kind = '', from = '', mail = '', req = null, busy = false; const say = t => { $('lgE').textContent = t; };
  const page = p => {
    const was = kind; kind = p; $('au').hidden = !p; $('lgA').hidden = !!p; say(''); if (!p) return; const q = PG[p];
    $('auT').textContent = q[0]; $('auG').textContent = p == 'code' && was == 'fgt' ? 'غيّر كلمة السر' : q[1]; $('auS').textContent = q[2]; $('auN').hidden = p != 'new'; $('auM').hidden = p == 'code'; $('auP').hidden = p == 'fgt' || p == 'code' && was != 'fgt'; $('auC').hidden = p != 'code';
    $('auP').placeholder = p == 'code' ? 'كلمة السر الجديدة' : p == 'new' ? 'كلمة السر، 6 حروف أو أكثر' : 'كلمة السر'; $('auP').autocomplete = p == 'in' ? 'current-password' : 'new-password'; $('auH').textContent = '';
    if (p == 'code') { from = was; $('auC').value = ''; if (was == 'fgt') $('auP').value = ''; $('auH').textContent = 'أرسلنا رمزا من 6 أرقام إلى ' + mail + '. إذا ما لقيته شوف البريد غير المرغوب.'; } else if (p != 'fgt') $('auH').textContent = 'حساب Fire City نفسه يشتغل هنا.';
  };
  const finish = a => { page(''); $('auP').value = ''; $('login').hidden = true; ACC.me = a; ACC.save(); if (a.n) { $('nick').value = String(a.n).slice(0, 14); $('nick').dispatchEvent(new Event('input')); } };
  const into = (r, k) => finish({ k, id: String(r.id), n: String(r.n || '') });
  const doing = async f => { if (busy) return; busy = true; $('au').classList.add('wait'); say('لحظة…'); try { const e = await f(); say(e ? ERR[e] || ERR.busy : ''); } catch { say(window.isSecureContext ? ERR.net : 'الدخول بالبريد يحتاج التطبيق أو رابط https.'); } busy = false; $('au').classList.remove('wait'); };
  ACC.show = () => { page(''); $('login').hidden = false; };
  $('lgN').onclick = () => page('new'); $('lgI').onclick = () => page('in'); $('auX').onclick = () => { if (!busy) page(''); }; $('lgG').onclick = () => finish({ k: 'guest' });
  $('auS').onclick = () => { if (busy) return; if (kind != 'code') return page(PG[kind][3]); doing(async () => { const r = await ACC.ask(req); if (r.ok) setTimeout(() => say('أرسلنا رمزا جديدا')); return r.ok ? '' : r.e || 'busy'; }); };
  $('au').onsubmit = e => {
    e.preventDefault(); const p = $('auP').value, v = $('auC').value.replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632).replace(/\D/g, ''); if (kind != 'code') { mail = $('auM').value.trim().toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(mail)) return say(ERR.mail); }
    if (!$('auP').hidden && p.length < 6) return say('كلمة السر 6 حروف على الأقل'); if (kind == 'new' && $('auN').value.trim().length < 2) return say(ERR.name); if (kind == 'code' && v.length != 6) return say('الرمز من 6 أرقام'); document.activeElement?.blur?.();
    doing(async () => {
      let r; if (kind == 'in') { r = await ACC.ask({ a: 'log', m: mail, p: await ACC.mix(mail, p) }); if (r.ok) into(r, 'mail'); }
      else if (kind != 'code') { req = kind == 'new' ? { a: 'reg', m: mail, p: await ACC.mix(mail, p), n: $('auN').value.trim(), l: 'ar' } : { a: 'fgt', m: mail, l: 'ar' }; r = await ACC.ask(req); if (r.ok) page('code'); }
      else { r = await ACC.ask(from == 'fgt' ? { a: 'rst', m: mail, c: v, p: await ACC.mix(mail, p) } : { a: 'ver', m: mail, c: v }); if (r.ok) into(r, 'mail'); }
      return r.ok ? '' : r.e || 'busy';
    });
  };
  // لوحة المفاتيح تغطي نص الجوال بالعرض، فنرفع الخانة اللي ينكتب فيها
  $('au').addEventListener('focusin', e => { if (e.target.tagName != 'INPUT' || !matchMedia('(pointer:coarse)').matches) return; const m = $('lgM'); m.style.transform = ''; m.style.transform = `translateY(${Math.min(0, 14 - e.target.getBoundingClientRect().top)}px)`; });
  $('au').addEventListener('focusout', () => setTimeout(() => { if (!$('au').contains(document.activeElement) || document.activeElement.tagName != 'INPUT') $('lgM').style.transform = ''; }, 60));
  const app = window.AshApp; $('lgD').onclick = () => { if (!app?.discord) return say('الدخول بديسكورد يشتغل في تطبيق الأندرويد فقط.'); say('وافق في صفحة ديسكورد ثم ارجع للعبة'); app.discord(); };
  const back = async () => { let a; try { a = JSON.parse(app?.takeAuth?.() || 'null'); } catch { } if (!a || $('login').hidden) return; if (!a.tk) return say(WHY[a.e] || WHY.net); say('نجهز حسابك…'); const r = await ACC.ask({ a: 'dis', k: a.tk }); r.ok ? into(r, 'discord') : say(ERR[r.e] || ERR.busy); };
  addEventListener('ash-auth', back); ACC.load(); ACC.back = back;
}
