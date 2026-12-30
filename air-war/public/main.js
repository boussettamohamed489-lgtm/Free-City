// التشغيل: القائمة، التحكم، حلقة الرسم
'use strict';
let CAM;
{
  const $ = i => document.getElementById(i), store = { get(k, d) { try { return localStorage.getItem('ash_' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('ash_' + k, v); } catch { } } };
  const touch = matchMedia('(pointer:coarse)').matches; document.body.classList.toggle('touch', touch);
  let R, scene, sun, ji = Math.max(0, JET_IDS.indexOf(store.get('jet', 'f35'))), show, paused = false, last = 0, q, spin = 2.5;
  for (const [i, d] of [['ctl', '0'], ['dif', '1'], ['sta', '0'], ['qua', touch ? '2' : '1']]) { const kk = i == 'qua' ? 'gfx2' : i; $(i).value = store.get(kk, d); $(i).onchange = () => { store.set(kk, $(i).value); if (i == 'qua') location.reload(); }; }
  $('nick').value = store.get('nick', 'صقر ' + (10 + Math.random() * 89 | 0)); $('nick').oninput = () => store.set('nick', $('nick').value);

  let hdT; const pick = d => { ji = (ji + d + JET_IDS.length) % JET_IDS.length; const id = JET_IDS[ji], J = JETS[id]; store.set('jet', id); if (show) scene.remove(show); show = makeJet(id); show.userData.gear.visible = true; setEngine(show, .2, 1); show.position.set(0, WORLD.base.y + 2.2, WORLD.base.z); scene.add(show); clearTimeout(hdT); hdT = setTimeout(() => ARMS.HD(id), 400);
    $('jn').textContent = J.name; $('jd').textContent = J.ar + (ELITE.includes(id) ? '. تقدر تضرب المنظومات المتطورة' : ''); const tw = J.ab * 1000 / (J.mass * 9.81), S = [['السرعة', J.vsl / 420, Math.round(J.vsl * 3.6) + ' km/h'], ['الدفع', tw / 1.4, tw.toFixed(2) + ' T/W'], ['المناورة', (J.g * J.roll) / 45, J.g + ' G'], ['التخفي', 1.05 - J.rcs * .75, ['عال', 'متوسط', 'ضعيف'][J.rcs < .4 ? 0 : J.rcs < .8 ? 1 : 2]]];
    $('spec').innerHTML = S.map(s => `<div><span>${s[0]}</span><i><b style="width:${clamp(s[1], .06, 1) * 100}%"></b></i><span>${s[2]}</span></div>`).join('');
    const L = J.load, w = J.w; $('arms').innerHTML = [J.gun ? J.gun[0] + ' ×' + J.gun[1] : 'بلا مدفع', ...[[w.ir, L[0]], [w.rad, L[1]], J.ext.lr, J.ext.arm, [w.agm, L[2]], [w.bomb, L[3]]].filter(a => a[1]).map(a => a[0] + ' ×' + a[1])].map(s => `<bdi>${s}</bdi>`).join('، '); };
  $('prev').onclick = () => pick(-1); $('next').onclick = () => pick(1);

  const KH = [['W S', 'رفع وخفض الأنف'], ['A D', 'ميلان ودوران'], ['Q E', 'دفة'], ['Shift / Z', 'زيادة وتقليل الدفع، فوق 100 الحارق'], ['Space / زر أيسر', 'المدفع'], ['F / زر أيمن', 'إطلاق السلاح'], ['1 - 7', 'اختيار السلاح'], ['R', 'الهدف التالي'], ['X', 'شعلات ضد الصواريخ الحرارية'], ['V', 'رقائق ضد الصواريخ الرادارية'], ['B', 'فرامل هوائية'], ['C', 'الكاميرا'], ['M', 'تشغيل توجيه الماوس']];
  const pause = v => { paused = v; $('pause').hidden = !v; if (v) { SND.engine(0, 0, false); SND.lock(0); $('ph').textContent = G.mode == 'solo' ? 'للتسليح والإصلاح: ارجع للقاعدة (المربع الأبيض في الرادار)، وخفّض الدفع تحت 30 والسرعة تحت 450 كم/س قرب المدرج، ثم توقف عليه. باتريوت وباراك MX ومقلاع داوود والقبة الحديدية تضربها فقط J-20 وF-35 وF-22 ورافال F5. للهروب من رادارها: انزل تحت 75 متر أو خلف الجبال، والباتريوت ما يشوف خلفه.' : 'اللعبة أونلاين لا تتوقف، انتبه لطائرتك.'; $('keys').innerHTML = touch ? '<span>العصا اليسرى للتوجيه، والشريط جنبها للدفع (فوق الخط البرتقالي حارق).</span><span>زر السلاح الأوسط يبدّل بين الأسلحة. الشعلات تخدع الصواريخ الحرارية (وأنت بدون حارق أفضل)، والرقائق تخدع الرادارية (وأنت تلف جانبي أفضل).</span>' : KH.map(k => `<span><kbd>${k[0]}</kbd> ${k[1]}</span>`).join(''); } };
  const go = async mode => {
    SND.on(); const online = mode != 'solo'; if (online) { if (NET.app) { NET.addr = NET.self || $('adr').value.trim(); if (!NET.addr) { $('net').textContent = 'اضغط «استضف الغرفة»، أو اكتب عنوان جهاز صاحبك المستضيف.'; return; } if (!/:\d+$/.test(NET.addr) && !/^wss?:/.test(NET.addr)) NET.addr += ':8080'; store.set('adr', $('adr').value.trim()); } $('net').textContent = 'جاري الدخول…'; try { await NET.join(mode); } catch { $('net').textContent = NET.app ? 'ما لقيت الغرفة. تأكد إنكم على نفس الواي فاي والعنوان صحيح.' : 'تعذر الدخول للغرفة. جرّب مرة ثانية أو العب فردي.'; return; } }
    if (touch && !window.AshApp) { try { await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } catch { } }
    if (show) scene.remove(show); $('menu').hidden = true; $('ui').hidden = false; G.wpn = 'ir'; G.start(mode, JET_IDS[ji], { nick: $('nick').value.trim() || 'طيار', real: $('ctl').value == '1', diff: +$('dif').value, runway: $('sta').value == '1' }); G.thr = G.me.thr; mouse = false; G.stick.x = G.stick.y = 0;
  };
  for (const m of ['solo', 'coop', 'pvp']) $(m).onclick = () => go(m);
  $('quit').onclick = () => { pause(false); G.stop(); G.state = 'menu'; NET.leave(); FX.shake = 0; $('ui').hidden = true; $('menu').hidden = false; $('net').textContent = netMsg; pick(0); };
  $('res').onclick = () => pause(false); $('pz').onclick = () => pause(true); $('mut').onclick = () => { SND.setMute(!SND.mute); $('mut').textContent = SND.mute ? 'تشغيل الصوت' : 'كتم الصوت'; };
  if (window.AshApp) { // داخل تطبيق أندرويد: لعب جماعي على نفس الشبكة
    $('lan').hidden = false; $('adr').value = store.get('adr', '');
    $('hst').onclick = () => { const a = AshApp.host(); if (!a) { $('net').textContent = 'شغّل الواي فاي أو نقطة الاتصال أولا.'; return; } NET.self = '127.0.0.1:8080'; $('adr').value = a; $('net').textContent = 'أنت المستضيف. خلي ربعك يكتبون: ' + a + ' ثم ادخلوا نفس النمط.'; };
    $('adr').oninput = () => { NET.self = null; };
    window.ashBack = () => { if (G.state != 'play') return false; pause(!paused); return true; }; window.ashHide = () => { if (G.state == 'play' && !paused) pause(true); };
  }
  let netMsg = ''; NET.init().then(ok => { netMsg = NET.app ? 'اللعب مع ربعك: كلكم على نفس الواي فاي، واحد يستضيف والباقي يكتبون عنوانه.' : ok ? 'الأونلاين جاهز. كل من يفتح اللعبة الآن يدخل نفس الساحة.' : 'الأونلاين غير متاح هنا. افتح اللعبة وأنت مسجل دخول في Claude.'; $('coop').disabled = $('pvp').disabled = !ok; if (G.state == 'menu') $('net').textContent = netMsg; });

  // لوحة المفاتيح والماوس
  let mouse = false; const play = () => G.state == 'play' && !paused;
  addEventListener('keydown', e => { if (e.code == 'Escape' || e.code == 'KeyP') { if (G.state == 'play') pause(!paused); return; } if (!play()) return; G.keys[e.code] = true; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat) return; const n = { Digit1: 'ir', Digit2: 'rad', Digit3: 'lr', Digit4: 'agm', Digit5: 'arm', Digit6: 'bomb', Digit7: 'art' }[e.code]; if (n) G.pick(n); else if (e.code == 'KeyF' || e.code == 'Enter') G.fire(); else if (e.code == 'KeyR' || e.code == 'Tab') { e.preventDefault(); G.nextTarget(); } else if (e.code == 'KeyX') G.flare(); else if (e.code == 'KeyV') G.chaff(); else if (e.code == 'KeyC') G.cam = (G.cam + 1) % 3; else if (e.code == 'KeyM') { mouse = !mouse; G.stick.x = G.stick.y = 0; G.say(mouse ? 'توجيه الماوس يعمل' : 'توجيه الماوس متوقف', 1.5); } });
  addEventListener('keyup', e => { G.keys[e.code] = false; }); addEventListener('blur', () => { G.keys = {}; G.trig = false; }); addEventListener('contextmenu', e => e.preventDefault());
  if (!touch) { const c = $('gl'); addEventListener('pointermove', e => { if (!mouse || !play()) return; const m = Math.min(innerWidth, innerHeight) * .42, f = v => { const a = clamp(v, -1, 1); return Math.abs(a) < .05 ? 0 : a * Math.abs(a); }; G.stick.x = f((e.clientX - innerWidth / 2) / m); G.stick.y = f(-(e.clientY - innerHeight / 2) / m); });
    c.addEventListener('pointerdown', e => { if (!play()) return; if (e.button == 0) G.trig = true; if (e.button == 2) G.fire(); }); addEventListener('pointerup', () => G.trig = false); }
  // لمس
  const drag = (el, f, end) => { let id = null; el.addEventListener('pointerdown', e => { id = e.pointerId; el.setPointerCapture(id); f(e, el.getBoundingClientRect()); }); el.addEventListener('pointermove', e => { if (e.pointerId === id) f(e, el.getBoundingClientRect()); }); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => { if (e.pointerId === id) { id = null; end && end(); } }); };
  const nub = $('stk').firstChild; drag($('stk'), (e, r) => { let x = (e.clientX - r.left) / r.width * 2 - 1, y = -((e.clientY - r.top) / r.height * 2 - 1), l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; l = 1; } nub.style.transform = `translate(${x * 50}px,${-y * 50}px)`; const k = l < .08 ? 0 : .35 + l * .65; G.stick.x = x * k; G.stick.y = y * k; }, () => { nub.style.transform = ''; G.stick.x = G.stick.y = 0; });
  drag($('thr'), (e, r) => { G.thr = clamp(1 - (e.clientY - r.top) / r.height, 0, 1) * 1.3; });
  const hold = (id, k) => { const e = $(id); e.addEventListener('pointerdown', v => { e.setPointerCapture(v.pointerId); G[k] = true; e.classList.add('on'); }); for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => { G[k] = false; e.classList.remove('on'); }); }; hold('gun', 'trig'); hold('brk', 'brk');
  for (const [id, f] of [['fire', () => G.fire()], ['flr', () => G.flare()], ['chf', () => G.chaff()], ['wp', () => G.cycle()], ['tg', () => G.nextTarget()], ['cam', () => { G.cam = (G.cam + 1) % 3; }]]) $(id).addEventListener('pointerdown', f);

  const cnt = w => w == 'art' ? G.arty : G.ammo[w], nm = w => w == 'art' ? 'مدفعية' : JETS[G.type].w[w] || JETS[G.type].ext[w][0], kind = { ir: 'حراري', rad: 'راداري', lr: 'بعيد المدى', agm: 'جو-أرض', arm: 'ضد الرادار', bomb: 'قنبلة', art: 'قصف' }, has = w => w == 'art' || (JETS[G.type].load[['ir', 'rad', 'agm', 'bomb'].indexOf(w)] ?? JETS[G.type].ext[w][1]) > 0; let uiT = 0, sig = '';
  $('arm2').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { G.pick(b.dataset.w); b.blur(); } });
  function panel() {
    const m = G.me, s = [G.wpn, ...G.weapons.map(cnt), G.ammo.gun | 0, G.ammo.fl, G.ammo.ch, G.type].join(); if (s != sig) { sig = s; $('arm2').innerHTML = G.weapons.filter(has).map(w => `<button data-w="${w}" class="${w == G.wpn ? 'on' : ''}">${nm(w)}<em>${cnt(w)}</em><small>${kind[w]}</small></button>`).join(''); $('wp').innerHTML = `${kind[G.wpn]}<em>${cnt(G.wpn)}</em>`; $('gun').lastChild.textContent = G.ammo.gun | 0; $('flr').lastChild.textContent = G.ammo.fl; $('chf').lastChild.textContent = G.ammo.ch; }
    $('sc').textContent = G.score.toLocaleString('en'); $('hpb').firstChild.style.width = clamp(m.hp / m.max, 0, 1) * 100 + '%'; $('hpb').firstChild.style.background = m.hp / m.max < .35 ? '#ff4a36' : '#8df0a4';
    $('i2').textContent = (G.mode == 'pvp' ? '' : 'الموجة ' + G.wave + '، ') + 'أسقطت ' + G.kills + '، خسرت ' + G.deaths; const P = [...G.jets.values()].filter(j => j.peer); $('i3').textContent = G.mode == 'solo' ? 'أهداف أرضية: ' + G.grd.filter(g => !g.dead && !(g.adv && !G.elite())).length + '، مدفع ' + (G.ammo.gun | 0) + '، شعلات ' + G.ammo.fl + '، رقائق ' + G.ammo.ch : NET.id ? (P.length + 1) + ' طيارين' + (P.length ? ': ' + P.sort((a, b) => b.kills - a.kills).slice(0, 4).map(p => p.name + ' ' + p.kills).join('، ') : '، بانتظار غيرك') : 'جاري الاتصال…';
    $('thr').firstChild.style.height = `calc(${G.thr / 1.3 * 100}% - 6px)`; $('thr').classList.toggle('ab', G.thr > 1);
  }
  function resize() { const w = innerWidth, h = innerHeight, d = devicePixelRatio || 1; R.setPixelRatio(Math.min(d, q.pr) * scale); R.setSize(w, h, false); CAM.aspect = w / h; CAM.updateProjectionMatrix(); HUD.size(w, h, Math.min(d, HUD.fast ? 1.5 : 2)); if (q.post) POST.size(R.domElement.width, R.domElement.height); }
  let scale = 1, slow = 0, avg = 16, seen = 0, hudT = 0;
  function frame(now) {
    requestAnimationFrame(frame); const raw = now - last, dt = Math.min(.05, raw / 1000 || .016); last = now; if (paused && G.mode == 'solo') return;
    // خفض الدقة تلقائيا إذا بطأ الجهاز
    if (raw < 1000 && ++seen > 20) { avg += (Math.min(raw, 250) - avg) * .1; if (avg > 24) { if ((slow += raw) > 900 && scale > .5) { scale = Math.max(.5, scale * clamp(Math.sqrt(19 / avg), .72, .92)); slow = 0; seen = 8; q.rub = Math.max(600, q.rub * .8); if (q.fx && scale < .72 && R.shadowMap.enabled) sun.castShadow = false; resize(); } } else slow = 0; }
    uTime.value += dt;
    if (G.state == 'play') { G.update(dt); G.camera(dt); SHD.update(G.me, q.fx); const p = G.me.pos; sun.target.position.copy(p); sun.position.copy(p).addScaledVector(SUN, 60); if ((uiT += dt) > .1) { uiT = 0; panel(); } }
    else { spin += dt * .12; const p = show.position, L = JETS[JET_IDS[ji]].L, w = innerWidth / innerHeight; const r = L * (w > 1.2 ? 1.12 : 1.9); CAM.fov = 42; CAM.updateProjectionMatrix(); show.rotation.y = spin; CAM.position.set(p.x + r * .32, p.y + L * .2, p.z + r); CAM.up.set(0, 1, 0); CAM.lookAt(p.x, p.y + L * .02, p.z); sun.target.position.copy(p); sun.position.copy(p).addScaledVector(t1.set(.3, .5, .6).normalize(), 60); }
    CAM.updateMatrixWorld(); cullRubble(CAM.position, q.rub); FX.update(dt); q.post ? POST.render(scene, CAM, G.state == 'play' && !G.me.dead ? clamp((G.me.vel.length() - 230) / 260, 0, 1) * .8 : 0) : R.render(scene, CAM); hudT += dt; if (!HUD.fast || hudT > .03) { HUD.draw(hudT); hudT = 0; }
  }
  setTimeout(async () => {
    try {
      const TIPS = ['انزل تحت 75 متر وتختفي عن أغلب الرادارات', 'الباتريوت ما يشوف خلفه، هاجمه من ورا', 'الشعلات للصواريخ الحرارية، والرقائق للرادارية', 'J-20 وF-35 وF-22 ورافال F5 فقط يضربون المنظومات المتطورة', 'الحارق يعطيك سرعة، لكنه يخليك أوضح للصواريخ الحرارية']; $('tip').textContent = TIPS[Math.random() * TIPS.length | 0]; const bar = (k, t) => { $('lb').firstChild.style.width = k * 100 + '%'; $('lt').textContent = t + ' ' + Math.round(k * 100) + '%'; };
      const pr = [0, 0], up = i => k => { pr[i] = k; bar((pr[0] * .3 + pr[1] * .7) * .85, 'تحميل الطائرات والعالم'); }; await Promise.all([loadTextures(up(0)), loadJets(up(1))]); bar(.92, 'بناء المدينة والتضاريس'); await new Promise(f => setTimeout(f, 300));
      const hi = $('qua').value == '1', med = $('qua').value == '2'; LITE = !hi && !med; HUD.fast = touch || !hi; q = { fx: hi, city: hi || med, post: hi, rub: hi ? 2600 : med ? 1500 : 800, pr: hi ? touch ? 1.5 : 2 : med ? 1.25 : 1 }; QHI = hi; R = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: !hi, powerPreference: 'high-performance', logarithmicDepthBuffer: false }); if (!R.capabilities.isWebGL2 || !R.extensions.has('EXT_color_buffer_float') && !R.extensions.has('EXT_color_buffer_half_float')) q.post = false; if (q.post) POST.init(R); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
      scene = new THREE.Scene(); CAM = new THREE.PerspectiveCamera(62, 1, 1.2, 42000); sun = buildWorld(scene, R, q).sun;
      if (hi) { R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = c.bottom = -16; c.right = c.top = 16; c.near = 5; c.far = 130; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; }
      FX.init(scene, q); HUD.init($('hud')); pick(0); G.init(scene); SHD.build(R, scene, G.grd); resize(); addEventListener('resize', resize); bar(1, 'جاهز'); $('load').classList.add('out'); setTimeout(() => $('load').remove(), 600); $('menu').hidden = false; requestAnimationFrame(frame);
    } catch (e) { console.error(e); $('lt').textContent = 'تعذر تشغيل الرسوم ثلاثية الأبعاد على هذا المتصفح. حدّث المتصفح أو جرّب جهازا آخر.'; }
  }, 60);
}
