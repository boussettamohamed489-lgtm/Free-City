// Every spoken line of the game: who says it and the text.  node voice/lines.mjs > voice/lines.json
import fs from 'fs'; const S = fs.readFileSync(new URL('../game/src/story.js', import.meta.url), 'utf8'), T = fs.readFileSync(new URL('../game/src/talk.js', import.meta.url), 'utf8'), o = [];
const add = (w, t) => { if (!o.some(l => l[0] === w && l[1] === t)) o.push([w, t]); };
for (const m of S.matchAll(/\.(say|narr|vo|mum|line)\(o, (?:'(\w+|القصة)', )?'([^']+)'/g)) add(m[1] === 'say' ? m[2] : m[1] === 'mum' ? 'mmi' : m[1] === 'vo' ? 'akh' : 'narr', m[3]);
const i = T.indexOf('const SAY = {'), SAY = eval('(' + T.slice(i + 12, T.indexOf('\n};', i) + 2) + ')');
for (const t of ['السلام عليكم!', 'شنو الجديد؟', 'فين نمشي هنا؟', 'هضر ليا على المدينة', 'بسلامة']) for (const w of ['akh', 'm', 'f']) add(w, t);
for (const w of ['m', 'f', 'om', 'of']) add(w, 'السلام عليكم. وصّلني عافاك، وبشوية فالطريق.');
for (const k in SAY) { const v = SAY[k]; if (k === 'way') { for (const d in v) for (const w of ['m', 'f', 'om', 'of']) add(w, v[d]); continue; } if (/^gw/.test(k)) { for (const t of v) add('m', t); continue; } if (/^cop/.test(k)) { for (const t of v) add('police', t); continue; } if (k === 'mom' || k === 'mad') { for (const t of v) add('mmi', t); continue; } if (Array.isArray(v)) for (const t of v) { add('m', t); add('f', t); } else if (k === 'city') for (const c in v) { add('m', v[c]); add('f', v[c]); } else for (const g in v) for (const t of v[g]) { if (g === 'o') { add('om', t); add('of', t); } else add(g, t); } }
fs.writeFileSync(new URL('lines.json', import.meta.url), JSON.stringify(o)); const n = {}; for (const [w] of o) n[w] = (n[w] || 0) + 1; console.log(o.length, n);
