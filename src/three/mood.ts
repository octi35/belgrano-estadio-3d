import * as THREE from 'three'

/**
 * Estado de ambiente de la escena, interpolado cuadro a cuadro en `Atmosphere`:
 *  - mood: 0 = vista general, 1 = dentro del estadio (tribuna / butaca)
 *  - day:  0 = noche con torres encendidas, 1 = tarde de sol
 */
export const mood = { value: 0, target: 0 }
export const day = { value: 0, target: 0 }

/** Brillo propio de las butacas (proporcional a su color de instancia). */
export const glow = { value: 0.3 }
/** Tiempo compartido por los shaders (público, banderas). */
export const time = { value: 0 }
export const dayUniform = { value: 0 }

/** Material de butacas: suma emisión proporcional al color de cada instancia. */
export function seatMaterial(roughness = 0.55) {
  const m = new THREE.MeshStandardMaterial({ roughness, metalness: 0.05 })
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = glow
    sh.fragmentShader =
      'uniform float uGlow;\n' +
      sh.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n totalEmissiveRadiance += vColor.rgb * uGlow;\n#endif',
      )
  }
  return m
}

/** GLSL: ruido de valor en 3D + posición y normal de mundo en el fragmento. */
const WORLD_VERT = (src: string) =>
  'varying vec3 vWP; varying vec3 vWN;\n' +
  src.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
    mat4 wm = modelMatrix;
    #ifdef USE_INSTANCING
      wm = modelMatrix * instanceMatrix;
    #endif
    vWP = (wm * vec4(position, 1.0)).xyz;
    vWN = normalize(mat3(wm) * (normal / vec3(dot(wm[0].xyz, wm[0].xyz), dot(wm[1].xyz, wm[1].xyz), dot(wm[2].xyz, wm[2].xyz))));`,
  )
const NOISE = `
  varying vec3 vWP; varying vec3 vWN; uniform float uDay;
  float wh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float wn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(mix(wh(i),wh(i+vec3(1,0,0)),f.x),mix(wh(i+vec3(0,1,0)),wh(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(wh(i+vec3(0,0,1)),wh(i+vec3(1,0,1)),f.x),mix(wh(i+vec3(0,1,1)),wh(i+vec3(1,1,1)),f.x),f.y),f.z); }
`

/** Hormigón / pintura con manchas, chorreaduras y juntas de encofrado. */
export function weather<T extends THREE.MeshStandardMaterial>(m: T, amount = 1): T {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uDay = dayUniform
    sh.vertexShader = WORLD_VERT(sh.vertexShader)
    sh.fragmentShader =
      NOISE +
      sh.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float big = wn(vWP * 0.22) * 0.6 + wn(vWP * 1.1) * 0.4;
        float drip = wn(vec3(vWP.x * 1.7, vWP.y * 0.12, vWP.z * 1.7)) * (1.0 - abs(vWN.y));
        float fine = wn(vWP * 6.0);
        float k = 0.86 + 0.24 * big - 0.16 * smoothstep(0.55, 0.9, drip) + 0.06 * (fine - 0.5);
        float joint = smoothstep(0.03, 0.0, abs(fract(vWP.y / 2.6) - 0.5) * 2.6 - 0.0) * (1.0 - abs(vWN.y));
        diffuseColor.rgb *= mix(1.0, k * (1.0 - 0.12 * joint), ${amount.toFixed(2)});`,
      )
  }
  m.customProgramCacheKey = () => 'weather' + amount
  return m
}

/** Casas del barrio: ventanas por piso, borde de losa y luces prendidas de noche. */
export function houseMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95 })
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uDay = dayUniform
    sh.vertexShader = WORLD_VERT(sh.vertexShader)
    sh.fragmentShader =
      NOISE +
      sh.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float wall = step(abs(vWN.y), 0.5);
          float u = abs(vWN.x) > abs(vWN.z) ? vWP.z : vWP.x;
          vec2 cell = vec2(u / 2.9, vWP.y / 3.0);
          vec2 id = floor(cell); vec2 f = fract(cell);
          float has = step(0.36, wh(vec3(id, floor((vWP.x + vWP.z) * 0.12))));
          float win = wall * has * step(0.24, f.x) * step(f.x, 0.74) * step(0.3, f.y) * step(f.y, 0.78);
          float lit = step(0.72, wh(vec3(id * 1.7, floor((vWP.x - vWP.z) * 0.1))));
          float grime = 0.84 + 0.26 * wn(vWP * 0.5) - 0.1 * wall * smoothstep(1.6, 0.0, vWP.y);
          diffuseColor.rgb *= grime;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.07, 0.09), win * 0.9);
          diffuseColor.rgb *= mix(1.0, 0.92 + 0.12 * step(0.5, fract(vWP.x * 0.8)), 1.0 - wall);`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          totalEmissiveRadiance += win * lit * (1.0 - uDay) * mix(vec3(1.0, 0.62, 0.26), vec3(0.75, 0.85, 1.0), step(0.8, wh(vec3(id, 3.0)))) * 0.75;`,
        )
  }
  return m
}

/** Copas de árbol: moteado de hojas. */
export function leafMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 1 })
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uDay = dayUniform
    sh.vertexShader = WORLD_VERT(sh.vertexShader)
    sh.fragmentShader =
      NOISE +
      sh.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float lf = wn(vWP * 2.6) * 0.55 + wn(vWP * 6.5) * 0.45;
        diffuseColor.rgb *= (0.45 + 1.0 * lf) * mix(0.62, 1.12, smoothstep(-0.6, 0.8, vWN.y));`,
      )
  }
  return m
}
