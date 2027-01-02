// A cheaper way to light things for phones: the same look, but dull surfaces skip mirrors and highlights, and soft shadows take 4 samples instead of 17.
import { THREE, MINI } from './util.js';
const put = (k, a, b) => { const s = THREE.ShaderChunk[k]; if (!s.includes(a)) { console.warn('lite: ' + k); return; } THREE.ShaderChunk[k] = s.replace(a, b); };
export function thin() { if (MINI) return;
  const k = 'shadowmap_pars_fragment', s = THREE.ShaderChunk[k], i = s.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), j = s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'); if (i > 0 && j > i) THREE.ShaderChunk[k] = s.slice(0, i) + `#if defined( SHADOWMAP_TYPE_PCF )
    vec2 sp=shadowCoord.xy*shadowMapSize-.5, sf=fract(sp), sq=(floor(sp)+.5)/shadowMapSize, sx=vec2(1./shadowMapSize.x,0.), sy=vec2(0.,1./shadowMapSize.y);
    shadow=mix(mix(texture2DCompare(shadowMap,sq,shadowCoord.z),texture2DCompare(shadowMap,sq+sx,shadowCoord.z),sf.x),mix(texture2DCompare(shadowMap,sq+sy,shadowCoord.z),texture2DCompare(shadowMap,sq+sx+sy,shadowCoord.z),sf.x),sf.y);
    ` + s.slice(j);
  // light from the sky comes from a second sky lamp (sky.js), so nothing has to be read from the picture of the sky
  put('lights_fragment_maps', 'iblIrradiance += getIBLIrradiance( geometryNormal );', '');
  put('lights_fragment_maps', 'radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', 'if(material.roughness<.62) radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );');
  put('lights_physical_pars_fragment', 'reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );', 'if(material.roughness<.75) reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );');
  put('lights_physical_pars_fragment', 'vec3 singleScattering = vec3( 0.0 );\n\tvec3 multiScattering', 'if(material.roughness>=.62) return;\n\tvec3 singleScattering = vec3( 0.0 );\n\tvec3 multiScattering');
}

/** A soft dark spot right under the feet: the shadow map is too coarse for them. Weak phones draw no real shadows, so their cars get one too. */
export class Spots {
  constructor(scene, n = 26, k = .52) { this.k = k; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.72)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); this.n = n; const m = this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: .5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), n); m.frustumCulled = false; m.renderOrder = 3; m.count = 0; scene.add(m); this.o = new THREE.Object3D(); }
  /** L: [x, height, z, width, length, turn] of everything that stands on the ground. */
  put(L, night) { const o = this.o; let i = 0; for (const [x, y, z, w, l, a] of L) { if (i >= this.n) break; o.position.set(x, y, z); o.rotation.set(0, a, 0); o.scale.set(w, 1, l); o.updateMatrix(); this.m.setMatrixAt(i++, o.matrix); } this.m.count = i; this.m.instanceMatrix.needsUpdate = true; this.m.material.opacity = this.k * (1 - night * .45); }
}
