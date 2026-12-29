import fs from 'fs'; import * as THREE from 'three';
globalThis.window = globalThis; globalThis.self = globalThis; globalThis.document = { createElementNS: () => ({ addEventListener() { }, removeEventListener() { }, set src(v) { } }) };
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
export const load = f => { const b = fs.readFileSync(f); return new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); };
export { THREE };
