import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import raw from '../data/barrio.json'
import { STREET_INFO } from '../data/info'
import { useTicketStore } from '../store/useTicketStore'
import { brickTexture, canvasTexture, glowTexture, towerTexture } from './textures'
import { day, houseMaterial, leafMaterial, time, weather } from './mood'

/**
 * Barrio Alberdi con la traza real (© colaboradores de OpenStreetMap, ODbL).
 * barrio.json está en metros y en el mismo sistema que la maqueta: centro de la cancha en el origen,
 * +x = Cuellar (Hualfin), -x = Heredia (Orgaz), +z = Preferencial (La Rioja), -z = Popular (La Tablada).
 */
type P2 = [number, number]
const OSM = raw as unknown as {
  streets: { n: string; k: string; p: P2[] }[]
  buildings: { l: number; n: string; p: P2[] }[]
  river: { n: string; p: P2[] }[]
  parks: { n: string; p: P2[] }[]
}

const noRay = () => null
const R_STREETS = 470
const R_CITY = 720

function rng(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

/* ------------------------------------------------ utilidades de planta */
function segDist(x: number, z: number, a: P2, b: P2) {
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)
}
function inPoly(x: number, z: number, p: P2[]) {
  let c = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c
  return c
}

const WIDTH: Record<string, number> = { primary: 13, secondary: 11, tertiary: 10, residential: 8.4, living_street: 7, pedestrian: 6.5, service: 5, footway: 2.4, cycleway: 2.6, path: 2, steps: 2.4 }
const ROADS = OSM.streets.filter((s) => WIDTH[s.k] && s.p.some((q) => Math.hypot(q[0], q[1]) < R_STREETS))
const CAR_ROADS = ROADS.filter((s) => ['primary', 'secondary', 'tertiary', 'residential', 'living_street'].includes(s.k))
const SEGS: { a: P2; b: P2; w: number }[] = CAR_ROADS.flatMap((s) => s.p.slice(1).map((b, i) => ({ a: s.p[i], b, w: WIDTH[s.k] })))
const ROAD_SEGS: { a: P2; b: P2; w: number }[] = ROADS.flatMap((s) => s.p.slice(1).map((b, i) => ({ a: s.p[i], b, w: WIDTH[s.k] })))

// el Suquía cerca del estadio: dos brazos alrededor de la Isla de los Patos
const RIVER: P2[][] = OSM.river.map((r) => r.p.filter((q) => Math.hypot(q[0], q[1]) < 960))
const RSEG = RIVER.flatMap((r) => r.slice(1).map((b, i) => ({ a: r[i], b })))
const riverDist = (x: number, z: number) => Math.min(...RSEG.map((s) => segDist(x, z, s.a, s.b)))
const AVENUE = OSM.streets.filter((s) => s.n === 'Intendente Ramón Bautista Mestre Sur').flatMap((s) => s.p).filter((q) => Math.hypot(q[0], q[1]) < 420)
/** Franja verde de la costanera: entre la avenida y el río. */
const COAST: P2[] = [...[...AVENUE].sort((a, b) => a[1] - b[1]), ...RIVER[0].filter((q) => Math.hypot(q[0], q[1]) < 420).sort((a, b) => b[1] - a[1])]

const roadGap = (x: number, z: number, segs = SEGS) => {
  let m = Infinity
  for (const s of segs) {
    if (Math.min(s.a[0], s.b[0]) - x > 40 || x - Math.max(s.a[0], s.b[0]) > 40 || Math.min(s.a[1], s.b[1]) - z > 40 || z - Math.max(s.a[1], s.b[1]) > 40) continue
    m = Math.min(m, segDist(x, z, s.a, s.b) - s.w / 2)
  }
  return m
}
const inClub = (x: number, z: number) => x > -62.5 && x < 104 && z > -119 && z < 105
const inFactory = (x: number, z: number) => x > -24 && x < 66 && z < -128 && z > -236
const inPark = (x: number, z: number) => OSM.parks.some((p) => inPoly(x, z, p.p)) || inPoly(x, z, COAST)
const isGreen = (x: number, z: number) => inPark(x, z) || riverDist(x, z) < 44

/** Cinta de ancho w a lo largo de una polilínea (con juntas en inglete). */
function strip(p: P2[], w: number, y: number) {
  const pos: number[] = []
  const idx: number[] = []
  p.forEach((q, i) => {
    const a = p[Math.max(0, i - 1)]
    const b = p[Math.min(p.length - 1, i + 1)]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const nx = (b[1] - a[1]) / l
    const nz = -(b[0] - a[0]) / l
    pos.push(q[0] + (nx * w) / 2, y, q[1] + (nz * w) / 2, q[0] - (nx * w) / 2, y, q[1] - (nz * w) / 2)
    if (i) {
      const k = (i - 1) * 2
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
    }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  g.setIndex(idx)
  return g
}
function flat(poly: P2[], y: number) {
  const s = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)))
  return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, y, 0)
}
function prism(poly: P2[], h: number) {
  const s = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)))
  return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2)
}

/* ------------------------------------------------ pisos, veredas, río */
const ground = weather(new THREE.MeshStandardMaterial({ color: '#6d6860', roughness: 1 }))
const plot = weather(new THREE.MeshStandardMaterial({ color: '#5f605f', roughness: 1 }))
const grass = weather(new THREE.MeshStandardMaterial({ color: '#4b6a31', roughness: 1, side: THREE.DoubleSide }))
const bankM = weather(new THREE.MeshStandardMaterial({ color: '#706b4c', roughness: 1, side: THREE.DoubleSide }))
const sidewalk = weather(new THREE.MeshStandardMaterial({ color: '#9a968e', roughness: 1, side: THREE.DoubleSide }))
const pathM = weather(new THREE.MeshStandardMaterial({ color: '#b9ab8c', roughness: 1, side: THREE.DoubleSide }))

function Ground() {
  const g = useMemo(
    () => ({
      walks: mergeGeometries(CAR_ROADS.map((s) => strip(s.p, WIDTH[s.k] + 5, -0.13)))!,
      paths: mergeGeometries(ROADS.filter((s) => !CAR_ROADS.includes(s)).map((s) => strip(s.p, WIDTH[s.k], s.k === 'service' ? -0.03 : -0.05)))!,
      coast: flat(COAST, -0.16),
      parks: mergeGeometries(OSM.parks.map((p) => flat(p.p, -0.15)))!,
      green: mergeGeometries(RIVER.map((r) => strip(r, 88, -0.18)))!,
      bank: mergeGeometries(RIVER.map((r) => strip(r, 25, -0.12)))!,
      water: mergeGeometries(RIVER.map((r) => strip(r, 14.5, -0.06)))!,
    }),
    [],
  )
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.24, 0]} raycast={noRay} receiveShadow material={ground}>
        <planeGeometry args={[2800, 2800]} />
      </mesh>
      <mesh geometry={g.green} material={grass} raycast={noRay} receiveShadow />
      <mesh geometry={g.coast} material={grass} raycast={noRay} receiveShadow />
      <mesh geometry={g.parks} material={grass} raycast={noRay} receiveShadow />
      <mesh geometry={g.bank} material={bankM} raycast={noRay} receiveShadow />
      <mesh geometry={g.water} raycast={noRay}>
        <meshStandardMaterial color="#46554e" roughness={0.12} metalness={0.55} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={g.walks} material={sidewalk} raycast={noRay} receiveShadow />
      <mesh geometry={g.paths} material={pathM} raycast={noRay} receiveShadow />
      {/* predio del club */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.07, 0]} raycast={noRay} receiveShadow material={plot}>
        <shapeGeometry args={[PLOT_SHAPE]} />
      </mesh>
    </group>
  )
}

/**
 * Predio del club. En la esquina NE se corta en diagonal siguiendo el cordón de la Costanera (Mestre Sur),
 * que ahí dobla hacia La Tablada; antes era un rectángulo que tapaba la avenida.
 * Coordenadas (x, -z) porque la forma se acuesta con una rotación de -90° en X.
 */
const PLOT_SHAPE = new THREE.Shape(
  ([[-62.5, 104], [103.5, 104], [103.5, -80], [86.9, -103.1], [81.1, -112.6], [66, -118], [-62.5, -118]] as const).map(([x, z]) => new THREE.Vector2(x, -z)),
)

/* ------------------------------------------------ calles con nombre (se pueden tocar) */
interface Street {
  name: string
  geo: THREE.BufferGeometry
  labels: { x: number; z: number; yaw: number }[]
}
const pretty = (n: string) => STREET_INFO[n]?.name ?? n.replace('Intendente Ramón Bautista Mestre', 'Costanera Mestre').replace('Doctor ', 'Dr. ')

const STREETS: Street[] = [...new Set(CAR_ROADS.map((s) => s.n))].filter(Boolean).map((name) => {
  const ways = CAR_ROADS.filter((s) => s.n === name)
  const labels: Street['labels'] = []
  for (const w of ways)
    w.p.slice(1).forEach((b, i) => {
      const a = w.p[i]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      const n = Math.floor(len / 62)
      for (let k = 0; k < Math.max(n, len > 34 ? 1 : 0); k++) {
        const f = (k + 0.5) / Math.max(1, n)
        const x = a[0] + (b[0] - a[0]) * f
        const z = a[1] + (b[1] - a[1]) * f
        if (Math.hypot(x, z) > 360) continue
        let yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0])
        if (yaw > Math.PI / 2) yaw -= Math.PI
        if (yaw < -Math.PI / 2 + 0.01) yaw += Math.PI
        labels.push({ x, z, yaw })
      }
    })
  return { name, geo: mergeGeometries(ways.map((s) => strip(s.p, WIDTH[s.k], s.k === 'primary' ? -0.085 : -0.1)))!, labels }
})

function StreetMesh({ st }: { st: Street }) {
  const mat = useMemo(() => weather(new THREE.MeshStandardMaterial({ color: '#3c3e41', roughness: 0.95, side: THREE.DoubleSide, emissive: '#1ba6e6', emissiveIntensity: 0 })), [])
  const label = useMemo(() => {
    const text = pretty(st.name).toUpperCase()
    const w = Math.max(384, text.length * 46)
    const tex = canvasTexture(w, 96, (ctx, cw, ch) => {
      ctx.clearRect(0, 0, cw, ch)
      ctx.fillStyle = '#ffffff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '700 74px "Barlow Condensed", "Arial Narrow", sans-serif'
      ctx.fillText(text, cw / 2, ch / 2 + 4)
    })
    const g = new THREE.PlaneGeometry((w / 96) * 4.2, 4.2).rotateX(-Math.PI / 2)
    const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), Math.max(1, st.labels.length))
    const k = new THREE.Matrix4()
    st.labels.forEach((l, i) => m.setMatrixAt(i, k.makeRotationY(l.yaw).setPosition(l.x, 0.02, l.z)))
    m.count = st.labels.length
    m.frustumCulled = false
    m.raycast = () => undefined
    m.renderOrder = 1
    return m
  }, [st])
  useFrame(() => {
    const s = useTicketStore.getState()
    const on = s.street === st.name ? 0.75 + 0.2 * Math.sin(time.value * 4) : s.streetHover === st.name ? 0.4 : 0
    mat.emissiveIntensity += (on - mat.emissiveIntensity) * 0.2
    label.visible = s.phase === 'overview'
    ;(label.material as THREE.MeshBasicMaterial).opacity = STREET_INFO[st.name] ? 0.95 : 0.6
  })
  const can = () => useTicketStore.getState().phase === 'overview'
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (!can()) return
    e.stopPropagation()
    useTicketStore.getState().setStreetHover(st.name)
    document.body.style.cursor = 'pointer'
  }
  const onOut = () => {
    if (useTicketStore.getState().streetHover === st.name) useTicketStore.getState().setStreetHover(null)
    document.body.style.cursor = 'default'
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (!can() || e.delta > 6) return
    e.stopPropagation()
    useTicketStore.getState().setStreet(st.name)
  }
  return (
    <>
      <mesh geometry={st.geo} material={mat} receiveShadow onPointerMove={onMove} onPointerOut={onOut} onClick={onClick} />
      <primitive object={label} />
    </>
  )
}

/** Señales de ingreso sobre la calle elegida. */
const ACCESS: { street: string; text: string; p: [number, number, number] }[] = [
  { street: 'Doctor Arturo Orgaz', text: 'HEREDIA Y CELESTE', p: [-64, 15, 2] },
  { street: 'Hualfin', text: 'CUELLAR Y PALCOS', p: [98, 15, 2] },
  { street: 'La Rioja', text: 'PREFERENCIAL', p: [4, 20, 100] },
  { street: 'La Tablada', text: 'POPULAR PIRATA', p: [2, 18, -108] },
]
function AccessSigns() {
  const refs = useRef<(THREE.Sprite | null)[]>([])
  const mats = useMemo(
    () =>
      ACCESS.map((a) => {
        const tex = canvasTexture(640, 220, (ctx, w) => {
          ctx.fillStyle = '#ff7a2e'
          ctx.beginPath()
          ctx.roundRect(6, 6, w - 12, 140, 22)
          ctx.fill()
          ctx.beginPath()
          ctx.moveTo(w / 2 - 34, 144)
          ctx.lineTo(w / 2, 212)
          ctx.lineTo(w / 2 + 34, 144)
          ctx.fill()
          ctx.fillStyle = '#0a0d12'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.font = '600 38px "Barlow Condensed", sans-serif'
          ctx.fillText('ENTRADA', w / 2, 42)
          ctx.font = '800 72px "Barlow Condensed", sans-serif'
          ctx.fillText(a.text, w / 2, 100, w - 50)
        })
        return new THREE.SpriteMaterial({ map: tex, depthTest: false, toneMapped: false, transparent: true })
      }),
    [],
  )
  useFrame(() => {
    const s = useTicketStore.getState()
    ACCESS.forEach((a, i) => {
      const r = refs.current[i]
      if (!r) return
      r.visible = s.street === a.street && s.phase === 'overview'
      r.position.y = a.p[1] + Math.sin(time.value * 3) * 0.8
    })
  })
  return (
    <>
      {ACCESS.map((a, i) => (
        <sprite key={a.street} ref={(r) => (refs.current[i] = r)} position={a.p} scale={[32, 11, 1]} material={mats[i]} renderOrder={20} raycast={noRay} visible={false} />
      ))}
    </>
  )
}

/* ------------------------------------------------ casas */
function Houses() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const mat = useMemo(() => houseMaterial(), [])
  const real = useMemo(() => {
    // huellas reales mapeadas en OSM (hospital, galpones, edificios de Colón)
    const r = rng(3)
    const col: number[] = []
    const gs = OSM.buildings
      .filter((b) => b.p.length > 2 && b.n !== 'Julio César Villagra' && !inFactory(b.p[0][0], b.p[0][1]) && !inClub(b.p[0][0], b.p[0][1]))
      .map((b) => {
        const g = prism(b.p, b.l ? b.l * 3 + 1 : 4 + r() * 4.5)
        const c = new THREE.Color(['#d9d6cf', '#c6c3bb', '#a8a49d', '#b5624a', '#e6e4de'][Math.floor(r() * 5)])
        const n = g.attributes.position.count
        for (let i = 0; i < n; i++) col.push(c.r, c.g, c.b)
        return g
      })
    const g = mergeGeometries(gs)!
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    return g
  }, [])
  const realMat = useMemo(() => {
    const m = houseMaterial()
    m.vertexColors = true
    return m
  }, [])
  useFrame(() => {
    mat.color.setScalar(0.5 + 0.5 * day.value)
    realMat.color.setScalar(0.5 + 0.5 * day.value)
  })
  const items = useMemo(() => {
    const r = rng(11)
    const out: { x: number; z: number; w: number; d: number; h: number; c: THREE.Color }[] = []
    const palette = ['#d9d6cf', '#e6e4de', '#c6c3bb', '#b7b1a6', '#a8a49d', '#b5624a', '#c98262', '#8f8b84', '#efece6', '#9aa6ab']
    const put = (x: number, z: number, w: number, d: number, h: number) => out.push({ x, z, w, d, h, c: new THREE.Color(palette[Math.floor(r() * palette.length)]).multiplyScalar(0.75 + r() * 0.25) })
    for (let x = -R_CITY; x <= R_CITY; x += 11.4) {
      for (let z = -R_CITY; z <= R_CITY; z += 11.4) {
        const px = x + (r() - 0.5) * 2.4
        const pz = z + (r() - 0.5) * 2.4
        const far = Math.hypot(px, pz)
        if (far > R_CITY || inClub(px, pz) || inFactory(px, pz)) continue
        // afuera del radio mapeado: manzanas genéricas
        if (far > R_STREETS) {
          if (Math.abs(((px + 2000) % 96) - 48) > 42 || Math.abs(((pz + 2000) % 108) - 54) > 47) continue
        } else if (roadGap(px, pz, ROAD_SEGS) < 7.4) continue
        if (isGreen(px, pz)) continue
        if (r() < 0.06) continue
        const tall = far > 215 && (pz < 40 || pz > 350) && r() < 0.016
        const w = 7.6 + r() * 4
        const d = 7.6 + r() * 4
        const h = tall ? 18 + r() * 34 : 3 + r() * 4.5 + (r() < 0.1 ? 4.5 : 0)
        put(px, pz, tall ? 13 : w, tall ? 13 : d, h)
        if (!tall && r() < 0.42) put(px + (r() - 0.5) * 4.6, pz + (r() - 0.5) * 4.6, w * 0.45, d * 0.5, h + 1.4 + r() * 1.5)
      }
    }
    // manzana sudeste, entre Preferencial, Hualfin y La Rioja
    for (let x = 57; x < 102; x += 9.6) for (let z = 69; z < 103; z += 9) put(x + r() * 1.6, z + r() * 1.6, 8.4, 8, 3.4 + r() * 4)
    return out
  }, [])
  useEffect(() => {
    const m = new THREE.Matrix4()
    items.forEach((b, i) => {
      ref.current!.setMatrixAt(i, m.makeScale(b.w, b.h, b.d).setPosition(b.x, b.h / 2 - 0.2, b.z))
      ref.current!.setColorAt(i, b.c)
    })
    ref.current!.instanceMatrix.needsUpdate = true
    ref.current!.instanceColor!.needsUpdate = true
    mat.needsUpdate = true
  }, [items, mat])
  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, mat, items.length]} raycast={noRay} frustumCulled={false} receiveShadow castShadow>
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>
      <mesh geometry={real} material={realMat} raycast={noRay} castShadow receiveShadow />
    </group>
  )
}

/* ------------------------------------------------ árboles */
function Trees() {
  const crown = useRef<THREE.InstancedMesh>(null)
  const crownFar = useRef<THREE.InstancedMesh>(null)
  const trunk = useRef<THREE.InstancedMesh>(null)
  const items = useMemo(() => {
    const r = rng(23)
    const out: { x: number; z: number; s: number; c: THREE.Color }[] = []
    const palette = ['#3f5e2b', '#4c6e30', '#35522a', '#5b7a35', '#6f7f35', '#2f4a26', '#8a7a32']
    const add = (x: number, z: number, s: number, c?: string) => out.push({ x, z, s, c: new THREE.Color(c ?? palette[Math.floor(r() * palette.length)]) })
    // costanera, isla y plazas
    for (let i = 0; i < 2600; i++) {
      const x = -200 + r() * 560
      const z = -470 + r() * 520
      if (inClub(x, z) || inFactory(x, z)) continue
      const rd = riverDist(x, z)
      if (rd < 10) continue
      if (inPark(x, z) || rd < 42) {
        if (roadGap(x, z, ROAD_SEGS) > 2 && r() < (rd < 18 ? 0.9 : 0.42)) add(x, z, 2.8 + r() * 4)
      }
    }
    for (const p of OSM.parks.filter((q) => /Ceballos|Cisneros|Orgaz|cervecer/i.test(q.n))) {
      const xs = p.p.map((q) => q[0])
      const zs = p.p.map((q) => q[1])
      for (let i = 0; i < 46; i++) {
        const x = Math.min(...xs) + r() * (Math.max(...xs) - Math.min(...xs))
        const z = Math.min(...zs) + r() * (Math.max(...zs) - Math.min(...zs))
        if (inPoly(x, z, p.p)) add(x, z, 2.2 + r() * 2.6)
      }
    }
    // veredas
    for (const s of CAR_ROADS) {
      if (s.k === 'primary') continue
      s.p.slice(1).forEach((b, i) => {
        const a = s.p[i]
        const len = Math.hypot(b[0] - a[0], b[1] - a[1])
        for (let d = 6; d < len; d += 15) {
          if (r() > 0.46) continue
          const f = d / len
          const side = r() < 0.5 ? 1 : -1
          const off = WIDTH[s.k] / 2 + 1.5
          const x = a[0] + (b[0] - a[0]) * f + ((b[1] - a[1]) / len) * off * side
          const z = a[1] + (b[1] - a[1]) * f - ((b[0] - a[0]) / len) * off * side
          if (Math.hypot(x, z) < 420 && roadGap(x, z) > 0.8) add(x, z, 1.8 + r() * 1.9)
        }
      })
    }
    // patios
    for (let i = 0; i < 620; i++) {
      const x = -460 + r() * 920
      const z = -460 + r() * 920
      if (inClub(x, z) || inFactory(x, z) || isGreen(x, z) || roadGap(x, z) < 8) continue
      add(x, z, 1.8 + r() * 2.4)
    }
    // ejemplares de referencia de las fotos
    // terreno detrás de la Popular y de la punta norte de Cuellar (dron 2025): árboles grandes y sueltos
    add(39, -111, 10, '#4a6a30')
    add(47, -110, 8, '#3f5e2b')
    add(62, -103, 5, '#35522a')
    add(33, -97, 8.5, '#3f5e2b')
    add(58, -86, 6, '#4c6e30')
    add(72, -92, 4.2, '#5b7a35')
    add(82, -97, 5.2, '#35522a')
    add(74, -108, 5.6, '#4a6a30')
    add(56, -111, 4.4, '#3f5e2b')
    add(-6, -112, 4.8, '#4c6e30')
    add(-72.5, 18, 8.4, '#45602c')
    add(-74, 25, 6, '#3f5e2b')
    for (const [x, z, s] of [[-40, 104.6, 3.1], [-20, 104.2, 3.8], [-8, 104.6, 3.1], [16, 104.4, 3.3], [34, 104.4, 3.5]]) add(x, z, s, r() < 0.6 ? '#d283c4' : '#4c6e30')
    add(-62.6, 60, 2.9, '#d283c4')
    add(-62.6, 50, 2.5, '#dd9ccf')
    // la ochava del portal queda despejada
    return out.filter((t) => Math.hypot(t.x + 58, t.z - 92) > 21)
  }, [])
  const leaf = useMemo(() => leafMaterial(), [])
  // cerca: copa detallada; lejos: tres esferas
  const [near, far] = useMemo(() => [items.filter((t) => Math.hypot(t.x, t.z) < 190), items.filter((t) => Math.hypot(t.x, t.z) >= 190)], [items])
  const geoFar = useMemo(() => mergeGeometries([[0, 1.5, 0, 0.95], [0.5, 1.2, 0.35, 0.6], [-0.5, 1.2, -0.3, 0.62]].map(([x, y, z, s]) => new THREE.IcosahedronGeometry(s, 1).translate(x, y, z)))!, [])
  const geo = useMemo(() => {
    const parts = [
      [0, 1.45, 0, 0.85], [0.62, 1.2, 0.2, 0.56], [-0.6, 1.25, -0.25, 0.58], [0.1, 1.05, -0.66, 0.54], [-0.12, 1.1, 0.64, 0.56],
      [0.2, 2.0, 0.1, 0.56], [-0.35, 1.85, 0.3, 0.46], [0.45, 1.7, -0.45, 0.48], [0.5, 1.6, 0.5, 0.44], [-0.5, 1.7, -0.45, 0.44],
    ].map(([x, y, z, s]) => new THREE.IcosahedronGeometry(s, 1).translate(x, y, z))
    return mergeGeometries(parts)!
  }, [])
  useEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const up = new THREE.Vector3(0, 1, 0)
    ;([[crown.current!, near], [crownFar.current!, far]] as const).forEach(([mesh, list]) => {
      list.forEach((t, i) => {
        q.setFromAxisAngle(up, i * 1.7)
        mesh.setMatrixAt(i, m.compose(new THREE.Vector3(t.x, t.s * 0.3, t.z), q, new THREE.Vector3(t.s * 0.82, t.s, t.s * 0.82)))
        mesh.setColorAt(i, t.c)
      })
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    })
    items.forEach((t, i) => trunk.current!.setMatrixAt(i, m.makeScale(t.s * 0.13, t.s * 1.5, t.s * 0.13).setPosition(t.x, t.s * 0.7 - 0.2, t.z)))
    trunk.current!.instanceMatrix.needsUpdate = true
    leaf.needsUpdate = true
  }, [items, near, far, leaf])
  return (
    <group>
      <instancedMesh ref={crown} args={[geo, leaf, near.length]} raycast={noRay} frustumCulled={false} castShadow />
      <instancedMesh ref={crownFar} args={[geoFar, leaf, far.length]} raycast={noRay} frustumCulled={false} />
      <instancedMesh ref={trunk} args={[undefined, undefined, items.length]} raycast={noRay} frustumCulled={false}>
        <cylinderGeometry args={[0.7, 1, 1, 6]} />
        <meshStandardMaterial color="#4a3a2a" roughness={1} />
      </instancedMesh>
    </group>
  )
}

/* ------------------------------------------------ autos */
function carGeometry() {
  const part = (src: THREE.BufferGeometry, hex: string) => {
    const g = src.index ? src.toNonIndexed() : src
    const c = new THREE.Color(hex)
    const a = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < a.length; i += 3) c.toArray(a, i)
    g.setAttribute('color', new THREE.BufferAttribute(a, 3))
    g.deleteAttribute('uv')
    return g
  }
  // carrocería de perfil (capot, parabrisas, techo, luneta, baúl)
  const side = (pts: P2[], w: number) =>
    new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), { depth: w, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 1 }).translate(0, 0, -w / 2).rotateY(-Math.PI / 2)
  const wheels = [-1, 1].flatMap((x) => [-1.35, 1.3].map((z) => part(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 12).rotateZ(Math.PI / 2).translate(x * 0.8, 0.33, z), '#0b0c0e')))
  return mergeGeometries([
    part(side([[-2.1, 0.3], [2.1, 0.3], [2.15, 0.62], [2, 0.82], [0.95, 0.92], [-1.5, 0.95], [-2.1, 0.9], [-2.15, 0.6]], 1.62), '#ffffff'),
    part(side([[-1.45, 0.95], [0.95, 0.92], [0.35, 1.38], [-0.95, 1.42]], 1.4), '#12161b'),
    part(side([[-0.95, 1.4], [0.32, 1.37], [0.28, 1.45], [-0.9, 1.48]], 1.34), '#ffffff'),
    ...wheels,
    ...[-1, 1].flatMap((x) => [part(new THREE.BoxGeometry(0.32, 0.13, 0.06).translate(x * 0.58, 0.66, 2.2), '#fff6da'), part(new THREE.BoxGeometry(0.3, 0.12, 0.06).translate(x * 0.58, 0.72, -2.2), '#a01818')]),
  ])!
}

function Cars() {
  const moving = useRef<THREE.InstancedMesh>(null)
  const parked = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(carGeometry, [])
  const COLORS = ['#e8e8e8', '#1e2226', '#8b9096', '#a3342c', '#24466e', '#c9c9c9', '#55595e']
  const items = useMemo(() => {
    const r = rng(5)
    const out: { x: number; z: number; yaw: number }[] = []
    for (const s of CAR_ROADS) {
      if (s.k !== 'residential') continue
      s.p.slice(1).forEach((b, i) => {
        const a = s.p[i]
        const len = Math.hypot(b[0] - a[0], b[1] - a[1])
        for (let d = 9; d < len - 8; d += 6) {
          if (r() > 0.42) continue
          const sd = r() < 0.5 ? 1 : -1
          const f = d / len
          const ux = (b[0] - a[0]) / len
          const uz = (b[1] - a[1]) / len
          const x = a[0] + (b[0] - a[0]) * f + uz * 3.1 * sd
          const z = a[1] + (b[1] - a[1]) * f - ux * 3.1 * sd
          if (Math.hypot(x, z) < 330) out.push({ x, z, yaw: Math.atan2(ux * sd, uz * sd) })
        }
      })
    }
    // autos en el playón de Cuellar
    // (el terreno detrás de la Popular es de pasto y tierra, sin autos: dron 2025)
    for (let i = 0; i < 9; i++) if (r() < 0.8) out.push({ x: 100, z: -46 + i * 3, yaw: Math.PI / 2 })
    return out
  }, [])
  // tránsito: recorre Orgaz, Hualfin, La Rioja, La Tablada y la Costanera
  const traffic = useMemo(() => {
    const names = ['Doctor Arturo Orgaz', 'Hualfin', 'La Rioja', 'La Tablada', 'Intendente Ramón Bautista Mestre Sur']
    return names.flatMap((n, k) => {
      const ways = CAR_ROADS.filter((s) => s.n === n && s.p.length > 2)
      const w = ways.sort((a, b) => b.p.length - a.p.length)[0]
      if (!w) return []
      const pts = w.p.filter((q) => Math.hypot(q[0], q[1]) < 420).map(([x, z]) => new THREE.Vector3(x, -0.08, z))
      if (pts.length < 2) return []
      const path = new THREE.CurvePath<THREE.Vector3>()
      pts.slice(1).forEach((b, i) => path.add(new THREE.LineCurve3(pts[i], b)))
      return Array.from({ length: k === 4 ? 9 : 4 }, (_, i) => ({ path, off: i / (k === 4 ? 9 : 4) + k * 0.13, v: (k === 4 ? 11 : 6.5) / path.getLength(), lane: i % 2 ? 1 : -1, w: k === 4 ? 3 : 1.4 }))
    })
  }, [])
  useEffect(() => {
    const m = new THREE.Matrix4()
    const r = rng(9)
    items.forEach((c, i) => {
      parked.current!.setMatrixAt(i, m.makeRotationY(c.yaw).setPosition(c.x, -0.08, c.z))
      parked.current!.setColorAt(i, new THREE.Color(COLORS[Math.floor(r() * COLORS.length)]))
    })
    traffic.forEach((_, i) => moving.current!.setColorAt(i, new THREE.Color(COLORS[i % COLORS.length])))
    parked.current!.instanceMatrix.needsUpdate = true
    for (const k of [parked.current!, moving.current!]) {
      k.instanceColor!.needsUpdate = true
      ;(k.material as THREE.Material).needsUpdate = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, traffic])
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), p: new THREE.Vector3(), t: new THREE.Vector3() }), [])
  useFrame(() => {
    traffic.forEach((c, i) => {
      let u = (c.off + time.value * c.v * c.lane) % 1
      if (u < 0) u += 1
      c.path.getPointAt(u, tmp.p)
      c.path.getTangentAt(Math.min(0.999, Math.max(0.001, u)), tmp.t)
      tmp.t.multiplyScalar(c.lane)
      tmp.m.makeRotationY(Math.atan2(tmp.t.x, tmp.t.z)).setPosition(tmp.p.x - tmp.t.z * c.w, tmp.p.y, tmp.p.z + tmp.t.x * c.w)
      moving.current!.setMatrixAt(i, tmp.m)
    })
    moving.current!.instanceMatrix.needsUpdate = true
  })
  return (
    <group>
      <instancedMesh ref={parked} args={[geo, undefined, items.length]} raycast={noRay} frustumCulled={false} castShadow>
        <meshStandardMaterial vertexColors roughness={0.4} metalness={0.25} />
      </instancedMesh>
      <instancedMesh ref={moving} args={[geo, undefined, traffic.length]} raycast={noRay} frustumCulled={false}>
        <meshStandardMaterial vertexColors roughness={0.4} metalness={0.25} emissive="#ffffff" emissiveIntensity={0.02} />
      </instancedMesh>
    </group>
  )
}

/* ------------------------------------------------ gente en las veredas del estadio */
function Walkers() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(
    () => mergeGeometries([new THREE.CylinderGeometry(0.2, 0.15, 1.05, 6).translate(0, 0.85, 0).toNonIndexed(), new THREE.IcosahedronGeometry(0.15, 0).translate(0, 1.55, 0)])!,
    [],
  )
  const items = useMemo(() => {
    const r = rng(61)
    const lines: [P2, P2][] = [
      [[-61.7, -100], [-61.7, 92]], [[-62.4, 92], [-62.4, -100]], [[-50, 104.5], [60, 105]], [[60, 103.6], [-50, 103.6]],
      [[90, -50], [90, 56]], [[96, 50], [96, -40]], [[-50, -117.5], [60, -117]], [[20, -112], [34, -66]], [[-58, 96], [-30, 104]],
    ]
    return Array.from({ length: 260 }, () => {
      const l = lines[Math.floor(r() * lines.length)]
      const len = Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1])
      return { l, len, o: r(), v: (0.7 + r() * 0.6) / len, s: (r() - 0.5) * 2.4, c: r() }
    })
  }, [])
  useEffect(() => {
    items.forEach((p, i) => ref.current!.setColorAt(i, new THREE.Color(p.c < 0.5 ? '#1191d6' : p.c < 0.7 ? '#12161e' : p.c < 0.85 ? '#e9eef2' : '#6b7077')))
    ref.current!.instanceColor!.needsUpdate = true
    ;(ref.current!.material as THREE.Material).needsUpdate = true
  }, [items])
  const m = useMemo(() => new THREE.Matrix4(), [])
  useFrame(() => {
    const on = useTicketStore.getState().crowd
    ref.current!.visible = on
    if (!on) return
    items.forEach((p, i) => {
      const u = (p.o + time.value * p.v) % 1
      const [a, b] = p.l
      const ux = (b[0] - a[0]) / p.len
      const uz = (b[1] - a[1]) / p.len
      m.makeRotationY(Math.atan2(ux, uz)).setPosition(a[0] + (b[0] - a[0]) * u + uz * p.s, Math.abs(Math.sin(time.value * 5 + i)) * 0.05 - 0.05, a[1] + (b[1] - a[1]) * u - ux * p.s)
      ref.current!.setMatrixAt(i, m)
    })
    ref.current!.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[geo, undefined, items.length]} raycast={noRay} frustumCulled={false}>
      <meshLambertMaterial />
    </instancedMesh>
  )
}

/* ------------------------------------------------ tanques, postes, cables */
function StreetDetails() {
  const { tanks, poles } = useMemo(() => {
    const r = rng(31)
    const tanks: [number, number, number][] = []
    for (let i = 0; i < 620; i++) {
      const x = -270 + r() * 540
      const z = -270 + r() * 540
      if (inClub(x, z) || inFactory(x, z) || roadGap(x, z) < 10 || isGreen(x, z)) continue
      tanks.push([x, 4.4 + r() * 3.4, z])
    }
    const poles: [number, number][] = []
    for (let z = -110; z < 104; z += 24) poles.push([-62.2, z])
    for (let z = -78; z < 104; z += 24) poles.push([104.6, z])
    for (let x = -54; x < 104; x += 24) poles.push([x, 105.4])
    for (let x = -54; x < 66; x += 24) poles.push([x, -119.4])
    return { tanks, poles }
  }, [])
  const tankMesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.62, 0.68, 1.35, 10), new THREE.MeshStandardMaterial({ roughness: 0.8 }), tanks.length)
    const k = new THREE.Matrix4()
    tanks.forEach(([x, y, z], i) => {
      m.setMatrixAt(i, k.makeTranslation(x, y, z))
      m.setColorAt(i, new THREE.Color(i % 3 ? '#23272c' : '#b9bec2'))
    })
    m.frustumCulled = false
    m.raycast = () => undefined
    return m
  }, [tanks])
  const poleMesh = useMemo(() => {
    // postes del barrio pintados de celeste y negro, con luminaria
    const part = (g0: THREE.BufferGeometry, c: string) => {
      const g = g0.index ? g0.toNonIndexed() : g0
      const col = new THREE.Color(c)
      const a = new Float32Array(g.attributes.position.count * 3)
      for (let i = 0; i < a.length; i += 3) col.toArray(a, i)
      g.setAttribute('color', new THREE.BufferAttribute(a, 3))
      g.deleteAttribute('uv')
      return g
    }
    const cyl = (y: number, h: number) => new THREE.CylinderGeometry(0.15, 0.18, h, 8).translate(0, y, 0)
    const g = mergeGeometries([part(cyl(0.6, 1.2), '#14181d'), part(cyl(1.8, 1.2), '#2b9bd8'), part(cyl(5, 5.2), '#8d8f90'), part(new THREE.BoxGeometry(1.8, 0.09, 0.09).translate(-0.9, 7.5, 0), '#8d8f90'), part(new THREE.BoxGeometry(0.7, 0.12, 0.3).translate(-1.9, 7.45, 0), '#d8dcdf')])!
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), poles.length)
    const k = new THREE.Matrix4()
    poles.forEach(([x, z], i) => m.setMatrixAt(i, k.makeTranslation(x, 0, z)))
    m.frustumCulled = false
    m.raycast = () => undefined
    return m
  }, [poles])
  const wires = useMemo(() => {
    const pos: number[] = []
    for (let i = 0; i < poles.length - 1; i++) {
      const [ax, az] = poles[i]
      const [bx, bz] = poles[i + 1]
      if (Math.hypot(ax - bx, az - bz) > 30) continue
      for (const h of [7.1, 6.7, 6.3])
        for (let k = 0; k < 6; k++) for (const f of [k / 6, (k + 1) / 6]) pos.push(ax + (bx - ax) * f, h - Math.sin(f * Math.PI) * 0.7, az + (bz - az) * f)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    return g
  }, [poles])
  const beige = useMemo(() => houseMaterial(), [])
  return (
    <group>
      <primitive object={tankMesh} />
      <primitive object={poleMesh} />
      <lineSegments geometry={wires} raycast={noRay}>
        <lineBasicMaterial color="#15181c" transparent opacity={0.6} />
      </lineSegments>
      {/* edificios beige escalonados detrás de Preferencial */}
      {[0, 1, 2, 3].map((i) => (
        <group key={i} position={[14 + i * 25, 0, 372 + (i % 2) * 10]}>
          {[[0, 46, 17], [-6, 41, 6], [6, 41, 6], [0, 52, 9]].map(([x, h, w], k) => (
            <mesh key={k} position={[x, h / 2, 0]} material={beige} raycast={noRay}>
              <boxGeometry args={[w, h, 14]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

/* ------------------------------------------------ hitos: torre, chimenea, cervecería */
function Landmarks() {
  const tower = useMemo(() => towerTexture(), [])
  const brick = useMemo(() => brickTexture(), [])
  const towerMat = useMemo(() => new THREE.MeshStandardMaterial({ map: tower.map, emissiveMap: tower.emissive, emissive: '#ffffff', roughness: 0.9 }), [tower])
  useFrame(() => {
    towerMat.emissiveIntensity = 0.8 * (1 - day.value)
  })
  const brickMat = useMemo(() => {
    const t = brick.clone()
    t.repeat.set(5, 4)
    t.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map: t, roughness: 1, side: THREE.DoubleSide })
  }, [brick])
  // ladrillo en metros para las naves (UV de ExtrudeGeometry = metros)
  const brickM = useMemo(() => {
    const t = brick.clone()
    t.repeat.set(0.35, 0.35)
    t.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map: t, roughness: 1, side: THREE.DoubleSide })
  }, [brick])
  const rust = useMemo(() => weather(new THREE.MeshStandardMaterial({ color: '#9a5f45', roughness: 1, side: THREE.DoubleSide })), [])
  const halls = useMemo(() => {
    const walls: THREE.BufferGeometry[] = []
    const roofs: THREE.BufferGeometry[] = []
    for (const b of OSM.buildings.filter((q) => inFactory(q.p[0][0], q.p[0][1]))) {
      const xs = b.p.map((q) => q[0])
      const zs = b.p.map((q) => q[1])
      const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
      const h = 6.5
      walls.push(prism(b.p, h))
      // techo en dientes: frentes con remate ondulado hacia la cancha
      const n = Math.max(1, Math.round((x1 - x0) / 10))
      const w = (x1 - x0) / n
      const s = new THREE.Shape()
      s.moveTo(-w / 2, 0)
      s.quadraticCurveTo(-w * 0.32, 0.2, -w * 0.24, 1.5)
      s.quadraticCurveTo(0, 3.3, w * 0.24, 1.5)
      s.quadraticCurveTo(w * 0.32, 0.2, w / 2, 0)
      for (let i = 0; i < n; i++) roofs.push(new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 6 }).translate(x0 + w * (i + 0.5), h, z0))
    }
    return { walls: walls.length ? mergeGeometries(walls)! : null, roofs: roofs.length ? mergeGeometries(roofs)! : null }
  }, [])
  const B = ({ p, s, m }: { p: [number, number, number]; s: [number, number, number]; m: THREE.Material }) => (
    <mesh position={p} material={m} castShadow receiveShadow raycast={noRay}>
      <boxGeometry args={s} />
    </mesh>
  )
  return (
    <group>
      {/* torre blanca */}
      <B p={[-46, 43, -252]} s={[19, 86, 15]} m={towerMat} />
      <mesh position={[-46, 88, -252]} raycast={noRay}>
        <boxGeometry args={[9, 4.5, 8]} />
        <meshStandardMaterial color="#8a8078" />
      </mesh>
      {Array.from({ length: 22 }, (_, i) => (
        <mesh key={i} position={[-56.2, 12 + i * 3.3, -252]} raycast={noRay}>
          <boxGeometry args={[1.6, 0.5, 9]} />
          <meshStandardMaterial color="#c9ccce" />
        </mesh>
      ))}
      {/* chimenea */}
      <mesh position={[-50, 22, -190]} castShadow raycast={noRay}>
        <cylinderGeometry args={[1.2, 2.1, 44, 14]} />
        <meshStandardMaterial color="#a59a8c" roughness={1} />
      </mesh>
      {halls.walls && <mesh geometry={halls.walls} material={brickM} castShadow receiveShadow raycast={noRay} />}
      {halls.roofs && <mesh geometry={halls.roofs} material={rust} castShadow receiveShadow raycast={noRay} />}
      {/* torre almenada de la cervecería */}
      <B p={[-8, 7, -162]} s={[12, 14, 23]} m={brickMat} />
      <B p={[-9, 13.5, -164]} s={[9, 27, 9]} m={brickMat} />
      <B p={[0, 9.5, -158]} s={[8, 19, 8]} m={brickMat} />
      {[-1, 0, 1].flatMap((sx) => [-1, 0, 1].map((sz) => (sx || sz ? <B key={`${sx}${sz}`} p={[-9 + sx * 3.8, 27.8, -164 + sz * 3.8]} s={[1.3, 1.8, 1.3]} m={brickMat} /> : null)))}
      {[8, 13, 18, 23].map((y) => (
        <mesh key={y} position={[-9, y, -159.45]} raycast={noRay}>
          <planeGeometry args={[1.6, 2.6]} />
          <meshStandardMaterial color="#1b1410" />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------ luces de la ciudad (noche) */
function CityLights() {
  const tex = useMemo(() => glowTexture(), [])
  const ref = useRef<THREE.PointsMaterial>(null)
  const geo = useMemo(() => {
    const r = rng(77)
    const pos: number[] = []
    const col: number[] = []
    const warm = new THREE.Color('#ff9a45')
    const white = new THREE.Color('#dfeaff')
    const add = (x: number, y: number, z: number, c: THREE.Color, k: number) => {
      pos.push(x, y, z)
      col.push(c.r * k, c.g * k, c.b * k)
    }
    for (const s of CAR_ROADS)
      s.p.slice(1).forEach((b, i) => {
        const a = s.p[i]
        const len = Math.hypot(b[0] - a[0], b[1] - a[1])
        for (let d = 8; d < len; d += 24) {
          const f = d / len
          const x = a[0] + (b[0] - a[0]) * f
          const z = a[1] + (b[1] - a[1]) * f
          if (Math.hypot(x, z) < 520) add(x + 3, 7.5, z + 3, s.k === 'primary' || r() < 0.4 ? white : warm, 0.7 + r() * 0.6)
        }
      })
    for (let i = 0; i < 4200; i++) {
      const a = r() * Math.PI * 2
      const d = 120 + Math.pow(r(), 0.6) * 640
      const x = Math.cos(a) * d
      const z = Math.sin(a) * d
      if (inClub(x, z)) continue
      if (d < 420 && isGreen(x, z) && r() < 0.9) continue
      add(x, 3.5 + r() * (d > 260 ? 16 : 4), z, r() < 0.6 ? warm : white, 0.2 + r() * 0.8)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    return g
  }, [])
  useFrame(() => {
    if (ref.current) ref.current.opacity = 1 - day.value
  })
  return (
    <points geometry={geo} raycast={noRay} frustumCulled={false}>
      <pointsMaterial ref={ref} map={tex} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} size={8.5} sizeAttenuation fog={false} />
    </points>
  )
}

export function City() {
  return (
    <group>
      <Ground />
      {STREETS.map((s) => (
        <StreetMesh key={s.name} st={s} />
      ))}
      <AccessSigns />
      <Houses />
      <Trees />
      <Cars />
      <Walkers />
      <StreetDetails />
      <Landmarks />
      <CityLights />
    </group>
  )
}
