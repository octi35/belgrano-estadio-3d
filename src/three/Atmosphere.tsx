import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useTicketStore } from '../store/useTicketStore'
import { TOWERS } from './Exterior'
import { day, dayUniform, glow, mood, time } from './mood'

const FOG_NIGHT = new THREE.Color('#060a12')
const FOG_DAY = new THREE.Color('#a9cbeb')
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** Cúpula: noche con resplandor urbano en el horizonte / tarde con nubes. */
function Sky() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        toneMapped: false,
        uniforms: { uDay: dayUniform, uTime: time },
        vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: `
          varying vec3 vP; uniform float uDay; uniform float uTime;
          float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
          float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
            return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
          float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=.5; } return s; }
          void main(){
            vec3 d = normalize(vP);
            float y = max(d.y, 0.0);
            vec3 night = mix(vec3(0.016,0.022,0.036), vec3(0.002,0.004,0.010), smoothstep(0.0,0.45,y));
            night += vec3(0.05,0.028,0.012) * exp(-y*14.0);
            vec2 uv = d.xz / (y + 0.12);
            float cn = fbm(uv * 0.9 + uTime * 0.006);
            night += vec3(0.010,0.013,0.020) * smoothstep(0.45,0.8,cn) * smoothstep(0.02,0.3,y);
            vec3 sky = mix(vec3(0.55,0.76,1.0), vec3(0.02,0.16,0.70), smoothstep(0.0,0.3,y));
            float c = smoothstep(0.6,0.9,fbm(uv * 0.8 + uTime * 0.008)) * smoothstep(0.02,0.18,y);
            sky = mix(sky, vec3(1.25), c * 0.6);
            gl_FragColor = vec4(mix(night, sky, uDay), 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  )
  return (
    <mesh material={mat} raycast={() => null} frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[1500, 32, 24]} />
    </mesh>
  )
}

/** Torres encendidas de noche, sol de tarde (desde Heredia) de día. */
export function Atmosphere() {
  const phase = useTicketStore((s) => s.phase)
  const ambience = useTicketStore((s) => s.ambience)
  const crowd = useTicketStore((s) => s.crowd)
  const amb = useRef<THREE.AmbientLight>(null)
  const hemi = useRef<THREE.HemisphereLight>(null)
  const sun = useRef<THREE.DirectionalLight>(null)
  const spots = useRef<(THREE.SpotLight | null)[]>([])
  const { scene } = useThree()

  const targets = useMemo(
    () =>
      TOWERS.map(([x, z]) => {
        const o = new THREE.Object3D()
        o.position.set(-x * 0.35, 0, -z * 0.35)
        o.updateMatrixWorld()
        return o
      }),
    [],
  )

  useEffect(() => {
    mood.target = phase === 'overview' ? 0 : 1
  }, [phase])
  useEffect(() => {
    day.target = ambience === 'dia' ? 1 : 0
  }, [ambience])
  useEffect(() => {
    scene.fog = new THREE.Fog(FOG_NIGHT.clone(), 260, 820)
    scene.background = FOG_NIGHT.clone()
  }, [scene])

  // la geometría es fija: la sombra del sol se calcula solo al principio y al cambiar de ambiente
  useEffect(() => {
    const l = sun.current
    if (!l) return
    l.shadow.autoUpdate = false
    const ids = [50, 400, 1500].map((ms) => setTimeout(() => (l.shadow.needsUpdate = true), ms))
    return () => ids.forEach(clearTimeout)
  }, [ambience, crowd])

  useFrame((_, dt) => {
    const k = Math.min(1, dt * 2.4)
    time.value += Math.min(dt, 0.1)
    mood.value += (mood.target - mood.value) * k
    day.value += (day.target - day.value) * k
    const m = mood.value
    const d = day.value
    dayUniform.value = d
    glow.value = mix(mix(0.12, 0.2, m), 0.05, d)
    if (amb.current) amb.current.intensity = mix(0.1 + 0.16 * m, 1.05, d)
    if (hemi.current) hemi.current.intensity = mix(0.2 + 0.2 * m, 2.3, d)
    if (sun.current) sun.current.intensity = 3.5 * d
    spots.current.forEach((s) => s && (s.intensity = mix(1.75, 0, d)))
    const fog = scene.fog as THREE.Fog | null
    if (fog) {
      fog.color.copy(FOG_NIGHT).lerp(FOG_DAY, d)
      fog.near = mix(240, 330, d)
      fog.far = mix(760, 1050, d)
    }
  })

  return (
    <>
      <Sky />
      <ambientLight ref={amb} intensity={0.1} color="#b9d2f0" />
      <hemisphereLight ref={hemi} args={['#a9cbf5', '#3c4a2c', 0.16]} />
      <directionalLight
        ref={sun}
        position={[-58, 150, -92]}
        intensity={0}
        color="#ffe6c2"
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.25}
        shadow-camera-left={-130}
        shadow-camera-right={130}
        shadow-camera-top={120}
        shadow-camera-bottom={-120}
        shadow-camera-near={20}
        shadow-camera-far={380}
      />
      {TOWERS.map(([x, z], i) => (
        <spotLight
          key={i}
          ref={(s) => (spots.current[i] = s)}
          position={[x * 1.04, 36, z * 1.04]}
          target={targets[i]}
          angle={1.15}
          penumbra={0.75}
          decay={0}
          distance={215}
          intensity={1.75}
          color="#f3f7ff"
        />
      ))}
    </>
  )
}
