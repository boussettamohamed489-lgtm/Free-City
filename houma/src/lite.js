// A cheaper way to light things for phones: the same look, but dull surfaces skip mirrors and highlights, and soft shadows take 4 samples instead of 17.
import { THREE } from './util.js';
const put = (k, a, b) => { const s = THREE.ShaderChunk[k]; if (!s.includes(a)) { console.warn('lite: ' + k); return; } THREE.ShaderChunk[k] = s.replace(a, b); };
export function thin() {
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
