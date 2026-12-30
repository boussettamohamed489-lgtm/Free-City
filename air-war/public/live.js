// التحديث المباشر: يفحص عند فتح اللعبة وكل كم دقيقة في القائمة، وينزل اللي تغير فقط
'use strict';
const LIVE = {
  app: window.AshApp?.live ? window.AshApp : null, st: '', w: [],
  info() { try { return JSON.parse(this.app.liveInfo()); } catch { return {}; } },
  mb: n => n < 1e5 ? Math.max(1, Math.round(n / 1024)) + ' كيلوبايت' : (n / 1048576).toFixed(1) + ' ميجا',
  check() { if (this.app && this.st != 'get' && this.st != 'look') { this.st = 'look'; this.app.live(); } },
  // عند الفتح: ننتظر الفحص ثانيتين ونص بالكثير، وإذا فيه تحديث ننزله ونعيد الفتح عليه
  start(bar) {
    if (!this.app) return Promise.resolve(); if (this.info().ready) { this.app.liveApply(); return new Promise(() => { }); }
    return new Promise(go => { let t = setTimeout(go, 2500); this.on = (s, x) => { if (s == 'get') { clearTimeout(t); t = setTimeout(() => { this.on = null; go(); }, 25000); const [a, b] = x.split('/').map(Number); bar(b ? a / b : 0, 'تحديث جديد (' + this.mb(b) + ')'); } else { clearTimeout(t); if (s == 'ready') { bar(1, 'نركّب التحديث'); this.app.liveApply(); } else go(); } }; this.check(); });
  },
  menu(el) { // بعد التحميل: التحديثات الجديدة تظهر كزر، وما نقطع اللعب أبدا
    if (!this.app) return; this.app.liveOk(); const i = this.info(), show = (t, f) => { el.textContent = t; el.hidden = !t; el.disabled = !f; el.onclick = f || null; }; const b = document.querySelector('#menu .brand small'); if (b && i.v) b.textContent = 'ASH SKY  #' + i.v; let seen; try { seen = +localStorage.getItem('ash_live') || 0; localStorage.setItem('ash_live', i.v); } catch { }
    if (seen && i.v > seen && i.note) show('تحديث جديد: ' + i.note);
    this.on = (s, x) => { if (s == 'ready') show('تحديث جاهز: ' + x + '. اضغط لتركيبه', () => this.app.liveApply()); else if (s == 'app') show('فيه نسخة تطبيق أحدث لازم تنزلها', /^https:\/\/github\.com\//.test(x) ? () => this.app.openUrl(x) : null); };
    if (this.st == 'ready') this.on('ready', this.tx); else if (this.st == 'app') this.on('app', this.tx); setInterval(() => { if (G.state != 'play') this.check(); }, 240000);
  }
};
window.ashLive = (s, x) => { LIVE.st = s; LIVE.tx = x; LIVE.on?.(s, x); };
