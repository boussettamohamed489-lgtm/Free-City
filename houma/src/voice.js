// The recorded voices. Every line was spoken beforehand (voice/), one file each: assets/v/index.json tells which.
import { OUT } from './sound.js';
let I = null, url = x => x, cur = null; const C = new Map(), lips = new Set(), B = new Float32Array(512);
export const initVoice = u => { url = u; return fetch(u('assets/v/index.json')).then(r => r.json()).then(j => { I = j; }).catch(() => { I = {}; }); };
const key = (t, who, kinds) => { if (!I) return null; for (const k of [who, ...kinds]) if (I[k + '|' + t]) return I[k + '|' + t]; return null; };
export const has = (t, who, kinds = []) => key(t, who, kinds);
const get = f => { let p = C.get(f); if (!p) { const o = OUT(); if (!o) return Promise.reject(); p = fetch(url(`assets/v/${f}.ogg`)).then(r => r.arrayBuffer()).then(b => o.C.decodeAudioData(b)); C.set(f, p); p.catch(() => C.delete(f)); if (C.size > 60) C.delete(C.keys().next().value); } return p; };
/** Says a line. main: the story's voice, it stops the one before. Gives its length in seconds, or 0 when there is no recording. */
export function speak(t, who, kinds, { main, vol = 1, rate = 1, f } = {}) { const e = key(t, who, kinds); if (!e) return 0; const o = OUT(); if (main) hush(); if (!o || o.C.state !== 'running') return e[1]; const me = {}; if (main) cur = me; get(e[0]).then(b => { if (main && cur !== me) return; const s = o.C.createBufferSource(), g = o.C.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(o.out); s.start(); me.s = s; if (f) { const a = o.C.createAnalyser(); a.fftSize = 512; s.connect(a); const e_ = { a, f }; lips.add(e_); const end = () => lips.delete(e_); s.addEventListener('ended', end); } if (main) { o.duck(.35); s.onended = () => { if (cur === me) { cur = null; o.duck(1); } }; } }).catch(() => 0); return e[1] / rate; }
export function hush() { const c = cur; cur = null; OUT()?.duck(1); try { c?.s?.stop(); } catch { } }
/** Each picture: the mouths follow the sound. */
export function lipSync() { for (const e of lips) { e.a.getFloatTimeDomainData(B); let s = 0; for (const x of B) s += x * x; e.f.lip = Math.min(1, Math.sqrt(s / 512) * 6.5); } }
