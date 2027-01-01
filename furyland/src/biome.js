import { smooth } from './util.js';
// Six kinds of ground. The same circles with the same wavy edge are used by the scenery and by the shaders.
const C = { desert: [-400, 262, 150], snow: [-262, -425, 200], dry: [150, 450, 105], night: [-112, 466, 128], tropic: [410, 300, 165] };
const wob = (x, z) => Math.sin(x * .031 + z * .017) * 12 + Math.sin(z * .043 - x * .021) * 9;
export function biome(x, z) { const w = wob(x, z), o = {}; for (const k in C) { const [a, b, r] = C[k]; o[k] = smooth(r + 30, r - 30, Math.hypot(x - a, z - b) + w); } o.dry *= 1 - o.night; return o; }
const f = k => { const [a, b, r] = C[k]; return `smoothstep(${r + 30}.,${r - 30}.,length(p-vec2(${a}.,${b}.))+w)`; }, W = 'float w=sin(p.x*.031+p.y*.017)*12.+sin(p.y*.043-p.x*.021)*9.;';
export const BIO = `vec4 bioW(vec2 p){ ${W} vec4 b=vec4(${f('desert')},${f('snow')},${f('dry')},${f('night')}); b.z*=1.-b.w; return b; } float bioT(vec2 p){ ${W} return ${f('tropic')}; } float snowK(vec4 b,float t,float u){ return max(b.y,u*(1.-max(max(b.x,t),max(b.z,b.w)))); } float snowP(vec2 p,float u){ return snowK(bioW(p),bioT(p),u); }`;
