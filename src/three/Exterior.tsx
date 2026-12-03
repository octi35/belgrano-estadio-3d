import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALCOS_HALF, PALCOS_N, PALCOS_TIER as PAL, RING, SECTOR_BY_ID, eastS, rowD, rowY, rowsAt, southS, westS } from '../data/stadium'
import { MATCHES } from '../data/fixture'
import { useTicketStore } from '../store/useTicketStore'
import { loftProfile, ribbon, ringPoint, tierProfile } from './ring'
import { SPONSORS, canvasTexture, courtTexture, cuellarLettering, crestTexture, createScreen, gateTexture, glassFacade, glowTexture, panelRoof, signTexture, slatFacade, westWallTexture } from './textures'
import { day, weather } from './mood'

const noRay = () => null
const FACE = THREE.DoubleSide

/* materiales compartidos */
const concrete = weather(new THREE.MeshStandardMaterial({ color: '#9c968c', roughness: 0.95, side: FACE }))
const concreteLight = weather(new THREE.MeshStandardMaterial({ color: '#b4b8b6', roughness: 0.9, side: FACE }))
const concreteDark = weather(new THREE.MeshStandardMaterial({ color: '#5f5c57', roughness: 0.95, side: FACE }))
const celeste = weather(new THREE.MeshStandardMaterial({ color: '#35a9dc', roughness: 0.7, side: FACE, emissive: '#0b5c8a', emissiveIntensity: 0.25 }), 0.6)
const azul = weather(new THREE.MeshStandardMaterial({ color: '#1f78b8', roughness: 0.7, side: FACE, emissive: '#0a3f68', emissiveIntensity: 0.25 }), 0.6)
const white = new THREE.MeshStandardMaterial({ color: '#f2f4f5', roughness: 0.4 })
const steelDark = new THREE.MeshStandardMaterial({ color: '#333c46', roughness: 0.6, metalness: 0.3, side: FACE })

/** Vidrios / ventanas: de día reflejan, de noche se encienden. */
function useLit(tex: () => { map: THREE.Texture; emissive: THREE.Texture }, night = 0.9) {
  const mat = useMemo(() => {
    const t = tex()
    return new THREE.MeshStandardMaterial({ map: t.map, emissiveMap: t.emissive, emissive: '#ffffff', roughness: 0.45, metalness: 0.1, side: FACE })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useFrame(() => {
    mat.emissiveIntensity = night * (1 - day.value)
  })
  return mat
}

const Box = ({ p, s, m, cast = true }: { p: [number, number, number]; s: [number, number, number]; m: THREE.Material; cast?: boolean }) => (
  <mesh position={p} material={m} castShadow={cast} receiveShadow raycast={noRay}>
    <boxGeometry args={s} />
  </mesh>
)

/** Losa con antepecho que sigue el perímetro. */
function slab(s0: number, s1: number, d0: number, d1: number, y: number, parapet = 1.2) {
  return mergeGeometries([
    loftProfile([[d0, y - 0.5], [d0, y], [d1, y], [d1, y - 0.5]], s0, s1),
    loftProfile([[d1 - 0.3, y], [d1 - 0.3, y + parapet], [d1, y + parapet], [d1, y]], s0, s1),
  ])!
}

function Columns({ spots, w = 0.8, mat }: { spots: { x: number; z: number; h: number }[]; w?: number; mat: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useEffect(() => {
    const m = new THREE.Matrix4()
    spots.forEach((p, i) => ref.current!.setMatrixAt(i, m.makeScale(w, p.h, w).setPosition(p.x, p.h / 2, p.z)))
    ref.current!.instanceMatrix.needsUpdate = true
    ref.current!.computeBoundingSphere()
  }, [spots, w])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, spots.length]} material={mat} castShadow raycast={noRay}>
      <boxGeometry args={[1, 1, 1]} />
    </instancedMesh>
  )
}

/* ============================ SUR: edificio de Preferencial ============================ */
const PREF = SECTOR_BY_ID.preferencial.tier
const PREF_D = rowD(PREF, 27) + PREF.rowDepth + 0.3 // fondo de la tribuna
const PREF_Y = rowY(PREF, 27)

function SouthBuilding() {
  const facade = useLit(slatFacade, 0.8)
  const roof = useMemo(() => panelRoof(), [])
  const letters = useMemo(() => {
    const t = signTexture(2048, 128, '#3fb0e0', [{ t: 'B  E  L  G  R  A  N  O', size: 118, y: 70, color: '#0c141c' }])
    return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.28, roughness: 0.7 })
  }, [])
  const z0 = RING.zS + PREF_D
  const z1 = z0 + 13
  const zm = (z0 + z1) / 2
  const H = PREF_Y - 1.2
  return (
    <group>
      {/* bloque principal con listones verticales */}
      <Box p={[-1, H / 2, zm]} s={[70, H, z1 - z0]} m={concrete} />
      <mesh position={[-1, H + 0.06, zm]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow raycast={noRay}>
        <planeGeometry args={[69, z1 - z0 - 1]} />
        <meshStandardMaterial map={roof} roughness={1} />
      </mesh>
      <mesh position={[-1, 4.6 + (H - 4.6) / 2, z1 + 0.03]} material={facade} raycast={noRay}>
        <planeGeometry args={[70, H - 4.6]} />
      </mesh>
      <mesh position={[-1, 3.7, z1 + 0.05]} material={letters} raycast={noRay}>
        <planeGeometry args={[56, 1.9]} />
      </mesh>
      <mesh position={[-1, 1.37, z1 + 0.04]} material={celeste} raycast={noRay}>
        <planeGeometry args={[70, 2.75]} />
      </mesh>
      {/* cantina y baños nuevos arriba de la Preferencial (obra 2026): pabellón bajo de 52 m */}
      <Cantina x={-1} z={z0 + 6} y={H + 0.06} />
      {/* portones */}
      {[-18, -6, 6, 18, 28].map((x) => (
        <mesh key={x} position={[x, 1.25, z1 + 0.08]} raycast={noRay}>
          <planeGeometry args={[3.4, 2.5]} />
          <meshStandardMaterial color="#12324e" roughness={0.6} />
        </mesh>
      ))}
      {/* remate */}
      <Box p={[-1, H + 0.35, z1 - 0.2]} s={[70.4, 0.8, 0.5]} m={concreteLight} />
      <Box p={[-35.8, H + 0.35, zm]} s={[0.5, 0.8, 13]} m={concreteLight} />
      <Box p={[33.8, H + 0.35, zm]} s={[0.5, 0.8, 13]} m={concreteLight} />
      {/* escaleras abiertas en las dos puntas de la terraza (foto de dron) */}
      <Box p={[29.8, H + 1.1, z0 + 6]} s={[6.5, 2.2, 0.3]} m={concreteDark} />
      <Box p={[-32.2, H + 1.1, z0 + 6]} s={[6.5, 2.2, 0.3]} m={concreteDark} />
      {/* columna celeste con cartel vertical frente a la punta este */}
      <SignPillar x={36.2} z={62.6} rot={Math.PI} />
      {/* luz de vereda */}
      <StreetWash z={z1 + 2.5} />
    </group>
  )
}

/** Pabellón de la cantina sobre la terraza de la Preferencial: paredes claras, ventanas altas y techo en 4 paños. */
function Cantina({ x, z, y }: { x: number; z: number; y: number }) {
  const w = 52
  const d = 9.4
  const h = 3.2
  const roofTex = useMemo(
    () =>
      canvasTexture(1024, 192, (ctx, W, H) => {
        ctx.fillStyle = '#7d8579'
        ctx.fillRect(0, 0, W, H)
        for (let i = 0; i < 1800; i++) {
          ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '20,30,20'},${Math.random() * 0.08})`
          ctx.fillRect(Math.random() * W, Math.random() * H, 3, 3)
        }
        for (let i = 0; i < 40; i++) {
          ctx.fillStyle = 'rgba(40,50,45,0.25)'
          ctx.fillRect((i * W) / 40, 0, 2, H)
        }
        ctx.strokeStyle = '#f2f4f4'
        ctx.lineWidth = 9
        ctx.strokeRect(4, 4, W - 8, H - 8)
        for (let k = 1; k < 4; k++) {
          ctx.beginPath()
          ctx.moveTo((W * k) / 4, 0)
          ctx.lineTo((W * k) / 4, H)
          ctx.stroke()
        }
      }),
    [],
  )
  const winTex = useLit(() => glassFacade('#ffd08a'), 0.7)
  return (
    <group position={[x, y, z]}>
      <Box p={[0, h / 2, 0]} s={[w, h, d]} m={concreteLight} />
      <mesh position={[0, h + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow raycast={noRay}>
        <planeGeometry args={[w + 0.4, d + 0.4]} />
        <meshStandardMaterial map={roofTex} roughness={0.9} />
      </mesh>
      {/* ventanas altas hacia la tribuna y hacia La Rioja */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[0, h * 0.68, (sd * d) / 2 + sd * 0.02]} rotation={[0, sd < 0 ? Math.PI : 0, 0]} material={winTex} raycast={noRay}>
          <planeGeometry args={[w - 3, 0.9]} />
        </mesh>
      ))}
      {/* puertas al pasillo de arriba de la tribuna */}
      {[-18, -6, 6, 18].map((px) => (
        <mesh key={px} position={[px, 1.1, -d / 2 - 0.03]} rotation={[0, Math.PI, 0]} raycast={noRay}>
          <planeGeometry args={[2.2, 2.2]} />
          <meshStandardMaterial color="#1c5f8f" roughness={0.6} />
        </mesh>
      ))}
    </group>
  )
}

/** Columna celeste con un cartel vertical (las hay en las puntas de la Popular y de la Preferencial). */
function SignPillar({ x, z, rot }: { x: number; z: number; rot: number }) {
  const tex = useMemo(() => signTexture(1024, 128, '#2fa8dd', [{ t: SPONSORS[0], size: 92, y: 66, color: '#ffffff' }]), [])
  const H = 11
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh position={[0, H / 2, 0]} castShadow raycast={noRay}>
        <cylinderGeometry args={[0.62, 0.7, H, 20]} />
        <meshStandardMaterial color="#58b6e4" roughness={0.6} />
      </mesh>
      <mesh position={[0, H * 0.55, 0.66]} rotation={[0, 0, Math.PI / 2]} raycast={noRay}>
        <planeGeometry args={[H * 0.7, 0.95]} />
        <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.3} roughness={0.6} />
      </mesh>
      {[0.55, H - 0.4].map((y) => (
        <mesh key={y} position={[0, y, 0]} raycast={noRay}>
          <cylinderGeometry args={[0.72, 0.72, 0.18, 20]} />
          <meshStandardMaterial color="#e9eef1" roughness={0.6} />
        </mesh>
      ))}
    </group>
  )
}

/** Baño de luz cálida al pie de la fachada. */
function StreetWash({ z }: { z: number }) {
  const ref = useRef<THREE.MeshBasicMaterial>(null)
  const tex = useMemo(() => glowTexture(), [])
  useFrame(() => {
    if (ref.current) ref.current.opacity = 0.35 * (1 - day.value)
  })
  return (
    <mesh position={[4, 0.12, z]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRay}>
      <planeGeometry args={[80, 14]} />
      <meshBasicMaterial ref={ref} map={tex} color="#ffb469" transparent blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
  )
}

/** Esquina SE: rampas y balcones de hormigón escalonados, base celeste. */
function SouthEast() {
  const z1 = RING.zS + PREF_D + 13
  const tex1 = useMemo(() => signTexture(512, 512, '#1c8fd0', [{ t: SPONSORS[1], size: 110, y: 150, color: '#fff' }, { t: SPONSORS[2], size: 150, y: 340, color: '#fff' }]), [])
  const tex2 = useMemo(() => signTexture(768, 256, '#1c8fd0', [{ t: SPONSORS[2], size: 130, y: 136, color: '#fff' }]), [])
  const signMat = (t: THREE.Texture) => <meshStandardMaterial map={t} emissiveMap={t} emissive="#ffffff" emissiveIntensity={0.35} roughness={0.6} />
  const levels = [4.2, 8, 11.8]
  return (
    <group position={[7, 0, 0]}>
      {levels.map((y, i) => (
        <group key={y}>
          <Box p={[41 - i * 0.8, y, z1 - 10.5 + i * 0.5]} s={[17 - i * 1.6, 0.6, 21 - i]} m={concrete} />
          <Box p={[41 - i * 0.8, y + 0.9, z1 - i * 0.1]} s={[17 - i * 1.6, 1.3, 0.35]} m={concreteLight} />
          <Box p={[49.4 - i * 1.6, y + 0.9, z1 - 10.5 + i * 0.5]} s={[0.35, 1.3, 21 - i]} m={concreteLight} />
        </group>
      ))}
      {[33.5, 39, 44.5, 48.4].flatMap((x) => [z1 - 0.8, z1 - 10, z1 - 19].map((z) => <Box key={`${x}${z}`} p={[x, 5.9, z]} s={[0.8, 11.8, 0.8]} m={concreteDark} />))}
      <Box p={[41, 1.5, z1 - 0.4]} s={[17, 3, 0.5]} m={celeste} />
      <Box p={[49.2, 1.5, z1 - 10]} s={[0.5, 3, 20]} m={azul} />
      {/* cubos celestes de publicidad junto a la torre */}
      <group position={[46.5, 0, 62]}>
        <Box p={[0, 4.2, 0]} s={[6.5, 8.4, 5]} m={azul} />
        <mesh position={[-3.28, 5.4, 0]} rotation={[0, -Math.PI / 2, 0]} raycast={noRay}>
          <planeGeometry args={[4.8, 5.6]} />
          {signMat(tex1)}
        </mesh>
        <mesh position={[0, 5.4, 2.53]} raycast={noRay}>
          <planeGeometry args={[6.2, 5.6]} />
          {signMat(tex1)}
        </mesh>
        <Box p={[-6.4, 2.4, -1]} s={[6, 3, 2]} m={azul} />
        <mesh position={[-6.4, 2.6, 0.02]} raycast={noRay}>
          <planeGeometry args={[5.8, 2.4]} />
          {signMat(tex2)}
        </mesh>
        <mesh position={[-9.42, 2.6, -1]} rotation={[0, -Math.PI / 2, 0]} raycast={noRay}>
          <planeGeometry args={[1.9, 2.4]} />
          {signMat(tex2)}
        </mesh>
      </group>
    </group>
  )
}

/** Codo SO: anillo de hormigón con coronamiento de ladrillo, columnas a la vista y el portal con el escudo en la ochava. */
const brickTop = weather(new THREE.MeshStandardMaterial({ color: '#8a6a54', roughness: 1, side: FACE }))
function SouthWest() {
  // sigue el angostamiento de la grada hasta empalmar con Heredia (ver `taper` en stadium.ts)
  const { slabs, top, under, cols, base, low } = useMemo(() => {
    const sec = SECTOR_BY_ID.preferencial
    const s0 = southS(-24)
    const s1 = 5.97
    const back = (s: number) => rowD(PREF, rowsAt(sec, s)) + 0.3
    const D0 = (s: number) => back(s) - 0.5
    const D1 = (s: number) => back(s) + 1.6
    const yT = (s: number) => rowY(PREF, Math.max(0, Math.ceil(rowsAt(sec, s)) - 1)) + 1.1
    const cols: { x: number; z: number; h: number }[] = []
    for (let i = 0; i <= 10; i++) {
      const s = s0 + ((s1 - s0) * i) / 10
      const p = ringPoint(s, D1(s) - 0.7)
      cols.push({ x: p.x, z: p.z, h: yT(s) - 1 })
    }
    const L = (f: (s: number) => [number, number][]) => loftProfile(f, s0, s1, true, false, 30)
    return {
      slabs: mergeGeometries([L((s) => [[D0(s), 4.3], [D0(s), 4.8], [D1(s), 4.8], [D1(s), 4.3]]), L((s) => [[D1(s) - 0.3, 4.8], [D1(s) - 0.3, 5.9], [D1(s), 5.9], [D1(s), 4.8]])])!,
      // coronamiento: hormigón abajo, ladrillo arriba
      top: L((s) => [[D1(s) - 0.5, yT(s) - 2.1], [D1(s) - 0.5, yT(s)], [D1(s), yT(s)], [D1(s), yT(s) - 2.1]]),
      low: L((s) => [[D0(s), yT(s) - 3], [D1(s) + 0.15, yT(s) - 3], [D1(s) + 0.15, yT(s) - 2.1], [D0(s), yT(s) - 2.1]]),
      // panza inclinada de la grada que se ve entre las columnas
      under: ribbon(s0, s1, (s) => D0(s) - 3, 2.2, (s) => yT(s) - 3, 10),
      cols,
      base: ribbon(s0, s1, (s) => D1(s) - 1.6, 0, 3.4, 10),
    }
  }, [])
  const gate = useMemo(() => gateTexture(), [])
  const side = useMemo(() => signTexture(1024, 160, '#2fa8dd', [{ t: SPONSORS[3], size: 110, y: 84, color: '#ffffff' }]), [])
  const pref = useMemo(() => signTexture(1024, 130, '#14181d', [{ t: 'POPULAR PREFERENCIAL · PUERTA 9', size: 66, y: 68, color: '#ffffff' }]), [])
  const black = useMemo(() => signTexture(128, 384, '#0d1116', [{ t: SPONSORS[0], size: 46, y: 192, color: '#ffffff' }]), [])
  const p = ringPoint(5.46, rowD(PREF, rowsAt(SECTOR_BY_ID.preferencial, 5.46)) + 2.5)
  const lit = (t: THREE.Texture, k = 0.3) => <meshStandardMaterial map={t} emissiveMap={t} emissive="#ffffff" emissiveIntensity={k} roughness={0.7} />
  return (
    <group>
      <mesh geometry={slabs} material={concrete} castShadow receiveShadow raycast={noRay} />
      <mesh geometry={low} material={concrete} castShadow receiveShadow raycast={noRay} />
      <mesh geometry={top} material={brickTop} castShadow receiveShadow raycast={noRay} />
      <mesh geometry={under} material={concreteDark} raycast={noRay} />
      <mesh geometry={base} material={celeste} raycast={noRay} />
      <Columns spots={cols} w={1.3} mat={concrete} />
      <group position={[p.x, 0, p.z]} rotation={[0, Math.atan2(p.nx, p.nz), 0]}>
        {/* portal: cartel grande entre dos columnas, portón celeste y paneles negros */}
        <Box p={[0, 8.4, -0.35]} s={[11.4, 9.6, 0.8]} m={azul} />
        <mesh position={[0, 8.4, 0.08]} raycast={noRay}>
          <planeGeometry args={[11, 9.24]} />
          {lit(gate, 0.22)}
        </mesh>
        {[-6.2, 6.2].map((x) => (
          <Box key={x} p={[x, 6.8, -0.4]} s={[1, 13.6, 1.4]} m={concrete} />
        ))}
        <Box p={[0, 1.75, -0.2]} s={[4.6, 3.5, 0.3]} m={celeste} />
        {[-4, 4].map((x) => (
          <mesh key={x} position={[x, 1.75, 0]} raycast={noRay}>
            <planeGeometry args={[2.9, 3.5]} />
            {lit(black, 0.2)}
          </mesh>
        ))}
        {/* ala derecha: accesos a Preferencial */}
        <Box p={[12.5, 6.4, -1.2]} s={[10, 1.5, 0.4]} m={concrete} />
        <mesh position={[12.5, 6.4, -0.98]} raycast={noRay}>
          <planeGeometry args={[7, 1.2]} />
          {lit(side)}
        </mesh>
        <mesh position={[12.5, 4.2, -0.98]} raycast={noRay}>
          <planeGeometry args={[7, 0.8]} />
          {lit(pref)}
        </mesh>
        <Box p={[12.5, 1.7, -1.2]} s={[9.5, 3.4, 0.4]} m={celeste} />
        {[10, 15].map((x) => (
          <mesh key={x} position={[x, 1.4, -0.97]} raycast={noRay}>
            <planeGeometry args={[3.6, 2.8]} />
            <meshStandardMaterial color="#1c7fc0" roughness={0.6} />
          </mesh>
        ))}
        {/* escalera celeste en zigzag a la izquierda */}
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[-12, 2 + i * 2.6, -1.4]} rotation={[0, 0, i % 2 ? -0.5 : 0.5]} material={celeste} castShadow raycast={noRay}>
            <boxGeometry args={[6.4, 0.9, 1.6]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/* ============================ OESTE: Heredia, cabinas y fachada ============================ */
const HER = SECTOR_BY_ID.heredia.tier
const HER_D = rowD(HER, 21) + HER.rowDepth + 0.3

function West() {
  const cabin = useLit(() => glassFacade('#ffc069'), 0.5)
  const wall = useLit(westWallTexture, 0.6)
  const crest = useMemo(() => crestTexture(), [])
  const spot = useRef<THREE.MeshBasicMaterial>(null)
  // el edificio de cabinas corre casi de punta a punta de Heredia
  const sA = westS(47)
  const sB = westS(-38)
  // las cabinas apoyan sobre el fondo de la platea alta y vuelan 3,3 m sobre la galería (no pasan la vereda de Orgaz)
  const dC = HER_D - 1.3
  const dF = dC + 4.6
  const floor = 14.6 // piso de cabinas; debajo corre la galería techada
  const gal = rowY(HER, 21) + 0.6
  const geo = useMemo(() => {
    const top = floor + 2.9
    return {
      body: mergeGeometries([
        // losa de cabinas, antepecho, fondo y techo con alero
        loftProfile([[dC, floor - 0.35], [dC, floor + 0.55], [dC + 0.2, floor + 0.55], [dC + 0.2, floor - 0.35]], sA, sB),
        loftProfile([[dC + 0.2, floor - 0.35], [dC + 0.2, floor], [dF, floor], [dF, floor - 0.35]], sA, sB),
        loftProfile([[dF - 0.3, gal], [dF - 0.3, top], [dF, top], [dF, gal]], sA, sB),
        loftProfile([[dC - 0.5, top], [dC - 0.5, top + 0.4], [dF + 0.4, top + 0.6], [dF + 0.4, top + 0.2]], sA, sB),
        // piso y fondo de la galería
        loftProfile([[HER_D - 0.2, gal - 0.4], [HER_D - 0.2, gal], [dF, gal], [dF, gal - 0.4]], sA, sB),
      ])!,
      glassFront: ribbon(sA, sB, dC + 0.1, floor + 0.55, top, 57),
      // espalda de las cabinas hacia Orgaz: también vidriada (oficinas y prensa)
      glassBack: ribbon(sA, sB, dF + 0.03, floor + 0.3, top - 0.15, 57),
      // frente a la calle: paredón celeste corrido, dos niveles de ventanas
      street: ribbon(westS(57.5), westS(-66), HER_D + 3.2, 0, 9.6, 1e6),
      streetTop: loftProfile([[HER_D, 9.3], [HER_D, 9.7], [HER_D + 3.5, 9.7], [HER_D + 3.5, 9.3]], westS(57.5), westS(-66)),
      ends: mergeGeometries([
        loftProfile([[HER_D, 0], [HER_D, 9.5], [HER_D + 3.15, 9.5], [HER_D + 3.15, 0]], westS(57.5), westS(56.9)),
        loftProfile([[HER_D, 0], [HER_D, 9.5], [HER_D + 3.15, 9.5], [HER_D + 3.15, 0]], westS(-65.4), westS(-66)),
      ])!,
      back: ribbon(westS(57.9), 7.5, HER_D + 0.05, 9, 12.4, 10),
      // frente del pasillo entre la platea y la bandeja alta: hormigón gris oscuro (foto)
      band: ribbon(westS(57.9), westS(-69), rowD(HER, 10) - 0.04, rowY(HER, 9) + 0.25, rowY(HER, 10) + 0.05, 1e6),
      // tapa de hormigón en la punta sur de la platea baja, donde empalma con la curva de la Preferencial
      cap: loftProfile(tierProfile(HER, 0, 10), westS(57.95), westS(57.85)),
    }
  }, [sA, sB, dC, dF, floor])
  useMemo(() => {
    // UV del paredón: la textura ocupa todo el largo
    const uv = geo.street.attributes.uv as THREE.BufferAttribute
    let max = 0
    for (let i = 0; i < uv.count; i++) max = Math.max(max, uv.getX(i))
    if (max > 0 && max < 0.99) for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) / max)
  }, [geo])
  return (
    <group>
      <mesh geometry={geo.body} material={steelDark} castShadow receiveShadow raycast={noRay} />
      <mesh geometry={geo.glassFront} material={cabin} raycast={noRay} />
      <mesh geometry={geo.glassBack} material={cabin} raycast={noRay} />
      <mesh geometry={geo.street} material={wall} raycast={noRay} />
      <mesh geometry={geo.streetTop} material={concreteLight} castShadow receiveShadow raycast={noRay} />
      <mesh geometry={geo.ends} material={celeste} raycast={noRay} />
      {/* pilastra central azul con el escudo */}
      <Box p={[-RING.hx - HER_D - 3.5, 5.6, -2]} s={[0.9, 11.2, 4.6]} m={azul} />
      <mesh position={[-RING.hx - HER_D - 3.98, 7.6, -2]} rotation={[0, -Math.PI / 2, 0]} raycast={noRay}>
        <planeGeometry args={[3.6, 3.6]} />
        <meshStandardMaterial map={crest} emissiveMap={crest} emissive="#ffffff" emissiveIntensity={0.25} transparent alphaTest={0.4} />
      </mesh>
      {/* pilares y luces de la galería, baranda */}
      {Array.from({ length: 16 }, (_, i) => (
        <group key={i}>
          <Box p={[-RING.hx - dC - 0.1, (gal + floor) / 2, 46.6 - i * 5.6]} s={[0.22, floor - gal, 0.22]} m={steelDark} />
          <mesh position={[-RING.hx - dC - 1.4, floor - 0.38, 43.8 - i * 5.4]} rotation={[Math.PI / 2, 0, 0]} raycast={noRay}>
            <circleGeometry args={[0.22, 12]} />
            <meshBasicMaterial ref={i === 0 ? spot : undefined} color="#ffe2b0" toneMapped={false} />
          </mesh>
        </group>
      ))}
      {[0.55, 1].map((h) => (
        <Box key={h} p={[-RING.hx - HER_D, gal + h, 4.5]} s={[0.05, 0.05, 85]} m={steelDark} cast={false} />
      ))}
      {/* terraza central de dos niveles (cámaras de TV) */}
      <Box p={[-RING.hx - dC - 2.4, floor + 3.6, -3]} s={[5.4, 0.3, 17]} m={steelDark} />
      <Box p={[-RING.hx - dC - 4.6, floor + 5, -3]} s={[1, 2.6, 17]} m={steelDark} />
      <Box p={[-RING.hx - dC - 2.2, floor + 6.3, -3]} s={[6.4, 0.35, 18]} m={concreteDark} />
      {[0.5, 1].map((h) => (
        <Box key={h} p={[-RING.hx - dC + 0.1, floor + 3.75 + h, -3]} s={[0.06, 0.06, 17]} m={steelDark} cast={false} />
      ))}
      {[-10, -3, 4].map((z) => (
        <group key={z}>
          <Box p={[-RING.hx - dC, floor + 5, z - 1]} s={[0.2, 2.6, 0.2]} m={steelDark} />
          {/* cámara de TV */}
          <Box p={[-RING.hx - dC - 1, floor + 4.7, z + 1.5]} s={[0.9, 0.5, 0.4]} m={concreteDark} />
        </group>
      ))}
      <mesh geometry={geo.back} material={concreteLight} raycast={noRay} />
      <mesh geometry={geo.band} material={steelDark} raycast={noRay} />
      <mesh geometry={geo.cap} material={concrete} raycast={noRay} />
      <HerediaStair x={-RING.hx - dC - 1.6} z0={50.5} y0={gal} y1={floor + 3.2} />

    </group>
  )
}

/** Escalera de acero que sube de la galería al techo de las cabinas, en la punta sur (foto). */
function HerediaStair({ x, z0, y0, y1 }: { x: number; z0: number; y0: number; y1: number }) {
  const g = useMemo(() => {
    const n = Math.round((y1 - y0) / 0.19)
    const run = n * 0.26
    const steps: THREE.BufferGeometry[] = []
    for (let i = 0; i < n; i++) steps.push(new THREE.BoxGeometry(1.2, 0.04, 0.28).translate(x, y0 + (i + 1) * 0.19, z0 - i * 0.26))
    const len = Math.hypot(run, y1 - y0)
    const ang = Math.atan2(y1 - y0, run)
    const rails: THREE.BufferGeometry[] = []
    for (const sx of [-0.62, 0.62]) {
      rails.push(new THREE.BoxGeometry(0.06, 0.24, len).rotateX(ang).translate(x + sx, (y0 + y1) / 2, z0 - run / 2))
      rails.push(new THREE.BoxGeometry(0.04, 0.04, len).rotateX(ang).translate(x + sx, (y0 + y1) / 2 + 1, z0 - run / 2))
      for (let k = 0; k <= 4; k++) rails.push(new THREE.BoxGeometry(0.04, 1, 0.04).translate(x + sx, y0 + ((y1 - y0) * k) / 4 + 0.5, z0 - (run * k) / 4))
    }
    return mergeGeometries([...steps, ...rails])!
  }, [x, z0, y0, y1])
  return <mesh geometry={g} material={steelDark} castShadow raycast={noRay} />
}

/* ============================ ESTE: estructura de Cuellar ============================ */
const ALTA = SECTOR_BY_ID.cuellaralta.tier
function Cuellar() {
  const { frame, endBeam, deck, topEdge, topBack, sign } = useMemo(() => {
    const dTop = rowD(ALTA, 22) + ALTA.rowDepth + 0.3
    const yTop = rowY(ALTA, 22) - 1.3
    const d0 = ALTA.d0
    const y0 = ALTA.y0 - ALTA.frontDrop!
    const at = (d: number) => y0 + ((yTop - y0) * (d - d0)) / (dTop - d0)
    // pórtico: viga inclinada + dos columnas
    const pts: [number, number][] = [
      [d0, y0], [dTop, yTop], [dTop, yTop - 1.1], [27.4, at(27.4) - 1.5], [27, 0], [25.4, 0], [25.2, at(25.2) - 1.6],
      [21, at(21) - 1.5], [20.8, 0], [19.4, 0], [19.3, at(19.3) - 1.3], [14, at(14) - 0.75],
    ]
    const shape = new THREE.Shape(pts.map(([d, y]) => new THREE.Vector2(d, y)))
    const mk = (th: number, z: number) => new THREE.ExtrudeGeometry(shape, { depth: th, bevelEnabled: false }).translate(RING.hx, 0, z - th / 2)
    const N = 12
    const inner: THREE.BufferGeometry[] = []
    for (let i = 1; i < N; i++) inner.push(mk(0.7, -RING.eastHalf + (2 * RING.eastHalf * i) / N))
    // costados: canto blanco de la bandeja (el triángulo que se ve desde la esquina)
    const ends = [-1, 1].map((sg) => {
      const z = sg * (RING.eastHalf + 0.25)
      const edge = new THREE.Shape([
        [d0 - 0.1, y0 - 0.2], [d0 - 0.1, ALTA.y0 + 1], [dTop, rowY(ALTA, 22) + 1.4], [dTop + 0.1, yTop - 1.2],
      ].map(([d, y]) => new THREE.Vector2(d, y)))
      return mergeGeometries([mk(1.1, sg * (RING.eastHalf - 0.3)), new THREE.ExtrudeGeometry(edge, { depth: 0.5, bevelEnabled: false }).translate(RING.hx, 0, z - 0.25)])!
    })
    const deck = mergeGeometries([
      slab(2.01, 2.99, 13.4, 25.5, 4.6, 1.1),
      loftProfile([[14.2, 0], [14.2, 3], [14.5, 3], [14.5, 0]], 2.05, 2.95),
    ])!
    const topEdge = loftProfile([[dTop - 0.42, yTop + 0.6], [dTop - 0.42, rowY(ALTA, 22) + 3.3], [dTop + 0.25, rowY(ALTA, 22) + 3.3], [dTop + 0.25, yTop - 0.2]], 2, 3)
    const topBack = ribbon(2, 3, dTop + 0.28, yTop - 0.25, rowY(ALTA, 22) + 3.32, 10)
    return { topEdge, topBack, frame: mergeGeometries(inner)!, endBeam: mergeGeometries(ends)!, deck, sign: [RING.hx + dTop - 0.45, rowY(ALTA, 22) + 2.1] as const }
  }, [])
  const court = useMemo(() => courtTexture('#1f74c4', '#d9693b'), [])
  const letters = useMemo(() => cuellarLettering(), [])
  const crest = useMemo(() => crestTexture(), [])
  return (
    <group>
      <mesh geometry={frame} material={concreteLight} castShadow receiveShadow raycast={noRay} />
      <mesh geometry={endBeam} material={concreteLight} castShadow receiveShadow raycast={noRay} />
      <mesh geometry={deck} material={concrete} castShadow receiveShadow raycast={noRay} />
      <mesh geometry={topEdge} material={steelDark} castShadow raycast={noRay} />
      {/* desde la calle se ve la espalda de hormigón del cartel, no el panel negro */}
      <mesh geometry={topBack} material={concreteLight} raycast={noRay} />
      {/* "TRIBUNA TOMAS RODOLFO CUELLAR" en la fachada alta */}
      <mesh position={[sign[0], sign[1], 0]} rotation={[0, -Math.PI / 2, 0]} raycast={noRay}>
        <planeGeometry args={[2 * RING.eastHalf, 2.4]} />
        <meshStandardMaterial map={letters} roughness={0.85} emissive="#ffffff" emissiveMap={letters} emissiveIntensity={0.12} />
      </mesh>
      {/* paredes celestes bajo la bandeja */}
      <Box p={[RING.hx + 20, 1.6, 57.2]} s={[10, 3.2, 0.5]} m={celeste} />
      <Box p={[RING.hx + 20, 1.6, -57.2]} s={[10, 3.2, 0.5]} m={celeste} />
      {/* playón: piso y cancha azul */}
      <mesh position={[86, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow raycast={noRay}>
        <planeGeometry args={[37, 118]} />
        <meshStandardMaterial color="#85847f" roughness={1} />
      </mesh>
      {/* cancha de futsal azul pegada a Hualfín: x 76 a 98, z 4 a 47 (OpenStreetMap y dron abril 2026) */}
      <mesh position={[87, 0.06, 25.5]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow raycast={noRay}>
        <planeGeometry args={[42.7, 20.6]} />
        <meshStandardMaterial map={court} roughness={0.8} />
      </mesh>
      {/* escudo pintado en el piso del playón (foto cenital) */}
      <mesh position={[76, 0.05, -40]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRay}>
        <circleGeometry args={[6.5, 48]} />
        <meshStandardMaterial color="#d9dee2" roughness={0.9} />
      </mesh>
      <mesh position={[76, 0.07, -40]} rotation={[-Math.PI / 2, 0, -Math.PI / 2]} raycast={noRay}>
        <planeGeometry args={[11, 11]} />
        <meshStandardMaterial map={crest} transparent roughness={0.9} />
      </mesh>
      <Box p={[104.2, 1.3, -22]} s={[0.4, 2.6, 74]} m={celeste} />
      <Box p={[104.2, 1.3, 38]} s={[0.4, 2.6, 34]} m={celeste} />
      <Palcos />
      <CuellarEnds />
    </group>
  )
}

/**
 * Puntas de Cuellar: la bandeja baja y los palcos terminan antes que la alta.
 * Se completan con gradas de hormigón sin butacas, el cierre del entrepiso y una pared lateral, como en la cancha real.
 */
const BAJA = SECTOR_BY_ID.cuellarbaja.tier
function CuellarEnds() {
  const { walls } = useMemo(() => {
    const prof: [number, number][] = [[BAJA.d0, 0]]
    for (let r = 0; r <= 15; r++) {
      prof.push([rowD(BAJA, r), rowY(BAJA, r)], [rowD(BAJA, r) + BAJA.rowDepth, rowY(BAJA, r)])
    }
    const back = rowD(BAJA, 15) + BAJA.rowDepth
    prof.push([back + 0.45, rowY(BAJA, 15)], [back + 0.45, 0])
    const ends: [number, number][] = [[-RING.eastHalf, -51.5], [52, RING.eastHalf]]
    // entrepiso de palcos y cierre lateral (pared llena desde el piso hasta la bandeja alta)
    const yTop = SECTOR_BY_ID.cuellaralta.tier.y0 - 1.9
    const mezz: [number, number][] = [[back - 0.2, rowY(BAJA, 15)], [back - 0.2, yTop], [PAL.d0 + 2 * PAL.rowDepth + 1.2, yTop], [PAL.d0 + 2 * PAL.rowDepth + 1.2, rowY(BAJA, 15)]]
    const side: [number, number][] = [[BAJA.d0 - 0.05, 0], [BAJA.d0 - 0.05, BAJA.y0 + 1.05], [back + 0.5, rowY(BAJA, 15) + 1.1], [back + 0.5, 0]]
    const walls = mergeGeometries([
      ...ends.map(([z0, z1]) => loftProfile(mezz, eastS(Math.sign(z0) < 0 ? z0 : PALCOS_HALF), eastS(Math.sign(z0) < 0 ? -PALCOS_HALF : z1))),
      ...[-RING.eastHalf, RING.eastHalf].map((z) => loftProfile(side, eastS(z - (z < 0 ? 0 : 0.45)), eastS(z + (z < 0 ? 0.45 : 0)))),
    ])!
    return { walls }
  }, [])
  return (
    <group>
      <mesh geometry={walls} material={concrete} castShadow receiveShadow raycast={noRay} />
    </group>
  )
}

/** Palcos: tabiques blancos, antepecho azul, sala vidriada e iluminada detrás, entre las dos bandejas. */
function Palcos() {
  const w = (2 * PALCOS_HALF) / PALCOS_N
  const d0 = PAL.d0
  const dG = d0 + 2 * PAL.rowDepth + 0.35
  const yF = PAL.y0
  const yC = 10.35
  const inside = useMemo(
    () =>
      canvasTexture(1024, 256, (ctx, W, H) => {
        // una sala: pared clara, mesada, TV y puerta (se repite por palco)
        ctx.fillStyle = '#e9dcc2'
        ctx.fillRect(0, 0, W, H)
        const g = ctx.createLinearGradient(0, 0, 0, H)
        g.addColorStop(0, 'rgba(255,240,205,.9)')
        g.addColorStop(1, 'rgba(120,90,55,.35)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, W, H)
        ctx.fillStyle = '#0d1116'
        ctx.fillRect(560, 40, 250, 120)
        ctx.fillStyle = '#2f7fc4'
        ctx.fillRect(568, 48, 234, 104)
        ctx.fillStyle = '#79b84a'
        ctx.fillRect(568, 108, 234, 44)
        ctx.fillStyle = '#3a3230'
        ctx.fillRect(0, 190, 780, 66)
        ctx.fillStyle = '#8a7f78'
        ctx.fillRect(0, 182, 800, 14)
        ctx.fillStyle = '#c9bda8'
        ctx.fillRect(880, 30, 110, 226)
      }, true),
    [],
  )
  const roomMat = useMemo(() => new THREE.MeshStandardMaterial({ map: inside, emissiveMap: inside, emissive: '#fff0d4', roughness: 0.9, side: FACE }), [inside])
  useFrame(() => {
    roomMat.emissiveIntensity = 0.75 - 0.35 * day.value
  })
  const geo = useMemo(() => {
    const s0 = eastS(-PALCOS_HALF)
    const s1 = eastS(PALCOS_HALF)
    const parts: THREE.BufferGeometry[] = []
    const mull: THREE.BufferGeometry[] = []
    for (let i = 0; i <= PALCOS_N; i++) {
      const z = -PALCOS_HALF + i * w
      // tabique bajo que acompaña las dos filas
      parts.push(new THREE.BoxGeometry(2.7, 1.25, 0.1).translate(RING.hx + d0 + 1.25, yF + 0.6, z))
      mull.push(new THREE.BoxGeometry(0.12, yC - yF, 0.12).translate(RING.hx + dG, (yF + yC) / 2, z))
      if (i < PALCOS_N) mull.push(new THREE.BoxGeometry(0.08, yC - yF - 1, 0.08).translate(RING.hx + dG, (yF + yC) / 2 + 0.4, z + w * 0.72))
    }
    const room = ribbon(s0, s1, dG + 2.6, yF + 0.3, yC + 0.5, w)
    return {
      walls: mergeGeometries(parts)!,
      mull: mergeGeometries(mull)!,
      glass: ribbon(s0, s1, dG, yF + 1.05, yC, 10),
      room,
      floor: loftProfile([[d0 - 0.2, yF - 0.5], [d0 - 0.2, yF - 0.15], [dG + 2.7, yF - 0.15], [dG + 2.7, yF - 0.5]], s0, s1),
      ceil: loftProfile([[d0 - 0.2, yC], [d0 - 0.2, yC + 0.2], [dG + 2.7, yC + 1.6], [dG + 2.7, yC + 1.4]], s0, s1),
      front: ribbon(s0, s1, d0 - 0.32, yF - 0.75, yF + 0.55, 10),
      rail: ribbon(s0, s1, d0 - 0.32, yF + 0.92, yF + 0.98, 10),
      back: ribbon(s0, s1, dG + 2.75, 4.6, yC + 1.6, 10),
    }
  }, [d0, dG, w, yF])
  const lights = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.CircleGeometry(0.12, 10).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.6, 1.25), toneMapped: false }), PALCOS_N * 2)
    const k = new THREE.Matrix4()
    for (let i = 0; i < PALCOS_N * 2; i++) m.setMatrixAt(i, k.makeTranslation(RING.hx + d0 + 1.4, yC - 0.03, -PALCOS_HALF + (i + 0.5) * (w / 2)))
    m.frustumCulled = false
    m.raycast = () => undefined
    return m
  }, [d0, w])
  return (
    <group>
      <mesh geometry={geo.floor} material={concrete} receiveShadow raycast={noRay} />
      <mesh geometry={geo.ceil} material={concreteLight} receiveShadow raycast={noRay} />
      <mesh geometry={geo.front} material={azul} raycast={noRay} />
      <mesh geometry={geo.rail} material={steelDark} raycast={noRay} />
      <mesh geometry={geo.back} material={concreteLight} raycast={noRay} />
      <mesh geometry={geo.walls} castShadow receiveShadow raycast={noRay}>
        <meshStandardMaterial color="#eef1f2" roughness={0.8} />
      </mesh>
      <mesh geometry={geo.room} material={roomMat} raycast={noRay} />
      <mesh geometry={geo.mull} raycast={noRay}>
        <meshStandardMaterial color="#d7dbdd" roughness={0.6} />
      </mesh>
      <mesh geometry={geo.glass} raycast={noRay}>
        <meshStandardMaterial color="#cfe6f2" transparent opacity={0.16} roughness={0.05} metalness={0.3} side={FACE} depthWrite={false} />
      </mesh>
      <primitive object={lights} />
    </group>
  )
}

/* ============================ NORTE: espalda de la Popular ============================ */
const POP = SECTOR_BY_ID.popular.tier
function North() {
  const z0 = -RING.zN - rowD(POP, 18) - POP.rowDepth
  const zW = z0 - 2.6
  const crest = useMemo(() => crestTexture(), [])
  const oldWall = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c8c5bb', roughness: 1 }), [])
  // pasto ralo con manchones de tierra
  const lot = useMemo(() => {
    const t = canvasTexture(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#7f7f52'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 120; i++) {
        const x = Math.random() * w
        const y = Math.random() * h
        const r = 20 + Math.random() * 70
        const g = ctx.createRadialGradient(x, y, 0, x, y, r)
        const dirt = Math.random() < 0.45
        g.addColorStop(0, dirt ? 'rgba(150,128,96,0.55)' : 'rgba(86,112,52,0.5)')
        g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g
        ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
      }
      for (let i = 0; i < 5000; i++) {
        ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '60,80,35' : '170,150,110'},${Math.random() * 0.25})`
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2)
      }
    })
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(1 / 30, 1 / 30) // la forma usa UV en metros
    return t
  }, [])
  const vallas = useMemo(() => new THREE.MeshStandardMaterial({ color: '#86bfe2', roughness: 0.6, metalness: 0.3 }), [])
  // la Popular va de x = -46 a x = 38,6
  const cols = useMemo(() => Array.from({ length: 18 }, (_, i) => ({ x: -45.6 + (83.8 * i) / 17, z: z0 - 1.6, h: rowY(POP, 18) })), [z0])
  return (
    <group>
      <Columns spots={cols} w={0.7} mat={concreteDark} />
      <Box p={[-3.7, (rowY(POP, 18) + 1) / 2, z0 - 0.45]} s={[84.8, rowY(POP, 18) + 1, 0.2]} m={concrete} />
      <Box p={[-3.7, rowY(POP, 18) - 0.4, z0 - 0.8]} s={[85.4, 0.9, 2.4]} m={concrete} />
      <Box p={[-3.7, 4.6, z0 - 0.9]} s={[85.4, 0.5, 2]} m={concrete} />
      {/* galería de hormigón arriba de todo, con postes, de donde cuelgan los tirantes */}
      <Box p={[-3.7, rowY(POP, 18) + 2.7, z0 - 0.35]} s={[85, 0.35, 1.2]} m={concrete} />
      {Array.from({ length: 18 }, (_, i) => (
        <Box key={i} p={[-45.6 + (83.8 * i) / 17, rowY(POP, 18) + 1.9, z0 - 0.35]} s={[0.25, 1.6, 0.25]} m={concrete} />
      ))}
      {/* paredón pegado a la espalda: gris del lado de Cuellar, celeste con el escudo del lado de Heredia;
          en el medio, el portón por donde entran autos (dron del usuario) */}
      <Box p={[17.3, 1.6, zW]} s={[43.2, 3.2, 0.4]} m={oldWall} />
      <Box p={[-30.1, 1.6, zW]} s={[32.2, 3.2, 0.4]} m={celeste} />
      <mesh position={[-43.2, 1.65, zW - 0.22]} rotation={[0, Math.PI, 0]} raycast={noRay}>
        <planeGeometry args={[2.8, 2.8]} />
        <meshStandardMaterial map={crest} transparent alphaTest={0.4} roughness={0.8} />
      </mesh>
      {/* paredón sobre La Tablada */}
      <Box p={[2, 1.2, -116]} s={[128, 2.4, 0.4]} m={celeste} />
      {/* canchita de sintético detrás del paredón, del lado de Heredia */}
      <TrainingPitch x={-36} z={-101.9} w={43.5} d={26.2} />
      {/* terreno de pasto y tierra con árboles grandes, detrás de la Popular y de la punta norte de Cuellar */}
      {/* el borde este sigue el cordón de Hualfín y de la Costanera, que dobla en diagonal (Google Maps) */}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow raycast={noRay}>
        <shapeGeometry args={[LOT_SHAPE]} />
        <meshStandardMaterial map={lot} roughness={1} />
      </mesh>
      {/* vallas celestes apiladas en el terreno (foto de dron) */}
      {[[64, -104, 0.1], [66.5, -108, -0.2], [63, -111, 0.35], [68, -112.5, 0]].map(([x, z, r], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, r, 0]}>
          {[0, 1, 2, 3].map((k) => (
            <Box key={k} p={[k * 0.05, 0.12 + k * 0.16, 0]} s={[2.5, 0.12, 1.15]} m={vallas} />
          ))}
        </group>
      ))}
      {/* muro del terreno: Hualfín y la ochava de la Costanera hasta La Tablada */}
      <WallPath pts={[[103, -60], [103, -80], [86.9, -103.1], [81.1, -112.6], [66, -116]]} h={2.4} m={concrete} />
      {/* columna celeste con cartel vertical en la punta este, como en la foto */}
      <SignPillar x={37.4} z={-64} rot={0} />
    </group>
  )
}

/** Terreno de pasto detrás de la Popular y de la punta norte de Cuellar, recortado contra las calles (x, -z). */
const LOT_SHAPE = new THREE.Shape(
  ([[-14, -87.8], [38.6, -87.8], [38.6, -71], [103, -71], [103, -80], [86.9, -103.1], [81.1, -112.6], [66, -116], [-14, -116]] as const).map(
    ([x, z]) => new THREE.Vector2(x, -z),
  ),
)

/** Muro bajo que sigue una poligonal (x, z). */
function WallPath({ pts, h, m }: { pts: [number, number][]; h: number; m: THREE.Material }) {
  return (
    <group>
      {pts.slice(1).map(([x1, z1], i) => {
        const [x0, z0] = pts[i]
        const len = Math.hypot(x1 - x0, z1 - z0)
        return (
          <mesh key={i} position={[(x0 + x1) / 2, h / 2, (z0 + z1) / 2]} rotation={[0, -Math.atan2(z1 - z0, x1 - x0), 0]} material={m} castShadow receiveShadow raycast={noRay}>
            <boxGeometry args={[len + 0.4, h, 0.4]} />
          </mesh>
        )
      })}
    </group>
  )
}

/** Cancha de césped sintético detrás de la Popular (vista satelital): líneas, arcos y alambrado. */
function TrainingPitch({ x, z, w, d }: { x: number; z: number; w: number; d: number }) {
  const tex = useMemo(
    () =>
      canvasTexture(1024, 560, (ctx, W, H) => {
        const n = 10
        for (let i = 0; i < n; i++) {
          ctx.fillStyle = i % 2 ? '#2f7a3a' : '#2a7035'
          ctx.fillRect((i * W) / n, 0, W / n + 1, H)
        }
        for (let i = 0; i < 9000; i++) {
          ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '0,20,0' : '200,255,200'},${Math.random() * 0.06})`
          ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2)
        }
        const px = W / w
        const m = 1.5 * px
        ctx.strokeStyle = 'rgba(255,255,255,.9)'
        ctx.lineWidth = 0.1 * px * 1.4
        ctx.strokeRect(m, m, W - 2 * m, H - 2 * m)
        ctx.beginPath()
        ctx.moveTo(W / 2, m)
        ctx.lineTo(W / 2, H - m)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(W / 2, H / 2, 4 * px, 0, 7)
        ctx.stroke()
        for (const s of [0, 1]) {
          ctx.beginPath()
          const cx = s ? W - m : m
          ctx.arc(cx, H / 2, 6 * px, s ? Math.PI / 2 : -Math.PI / 2, s ? (Math.PI * 3) / 2 : Math.PI / 2)
          ctx.stroke()
        }
      }),
    [w],
  )
  const posts = useMemo(() => {
    const posts: [number, number][] = []
    const step = 3
    for (let i = 0; i <= w / step; i++) posts.push([x - w / 2 + i * step, z - d / 2], [x - w / 2 + i * step, z + d / 2])
    for (let j = 1; j < d / step; j++) posts.push([x - w / 2, z - d / 2 + j * step], [x + w / 2, z - d / 2 + j * step])
    return posts
  }, [x, z, w, d])
  const net = useMemo(() => {
    const t = canvasTexture(64, 64, (ctx, W, H) => {
      ctx.clearRect(0, 0, W, H)
      ctx.strokeStyle = 'rgba(40,46,52,.85)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(W, H)
      ctx.moveTo(W, 0)
      ctx.lineTo(0, H)
      ctx.stroke()
    })
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    return t
  }, [])
  const H = 4
  const sides = useMemo(
    () =>
      ([
        [x, z - d / 2, w, 0],
        [x, z + d / 2, w, 0],
        [x - w / 2, z, d, Math.PI / 2],
        [x + w / 2, z, d, Math.PI / 2],
      ] as const).map(([cx, cz, len, rot]) => {
        const t = net.clone()
        t.repeat.set(len * 2, H * 2)
        return { cx, cz, len, rot, t }
      }),
    [x, z, w, d, net],
  )
  return (
    <group>
      <mesh position={[x, 0.06, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow raycast={noRay}>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial map={tex} roughness={0.95} />
      </mesh>
      {/* arcos de fútbol 7 */}
      {[-1, 1].map((s) => (
        <group key={s} position={[x + s * (w / 2 - 1.6), 0, z]}>
          {[-1.8, 1.8].map((q) => (
            <Box key={q} p={[0, 1, q]} s={[0.1, 2, 0.1]} m={white} />
          ))}
          <Box p={[0, 2, 0]} s={[0.1, 0.1, 3.7]} m={white} />
        </group>
      ))}
      {/* alambrado perimetral */}
      <Columns spots={posts.map(([px, pz]) => ({ x: px, z: pz, h: H }))} w={0.08} mat={steelDark} />
      {sides.map(({ cx, cz, len, rot, t }, i) => (
        <mesh key={i} position={[cx, H / 2, cz]} rotation={[0, rot, 0]} raycast={noRay}>
          <planeGeometry args={[len, H]} />
          <meshStandardMaterial map={t} transparent alphaTest={0.2} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}

/* ============================ torres de luz ============================ */
export const TOWERS: [number, number][] = [
  [-43, -63], // NO: esquina abierta entre Heredia y la Popular
  [42.6, -62], // NE: esquina abierta entre la Popular y Cuellar (sombra en Google Maps)
  [43, 61.5], // SE: esquina entre Cuellar y la Preferencial
  [-58.5, 79.5], // SO: detrás de la esquina de la Preferencial (foto desde la Cuellar)
]
const TOWER_H = 33

function LightTowers() {
  const star = useMemo(() => glowTexture(true), [])
  const haze = useMemo(() => glowTexture(false), [])
  const lampMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), [])
  const starMat = useMemo(
    () => new THREE.SpriteMaterial({ map: star, color: '#eef5ff', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }),
    [star],
  )
  const hazeMat = useMemo(
    () => new THREE.SpriteMaterial({ map: haze, color: '#8fb6d8', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }),
    [haze],
  )
  // cabezal real: tres hileras escalonadas de proyectores redondos sobre barras
  const head = useMemo(() => {
    const cans: THREE.BufferGeometry[] = []
    const glass: THREE.BufferGeometry[] = []
    const frame: THREE.BufferGeometry[] = []
    ;[6, 6, 5, 4].forEach((n, r) => {
      const y = 1.9 - r * 1.15
      frame.push(new THREE.BoxGeometry(n * 0.95, 0.1, 0.12).translate(0, y - 0.46, -0.1))
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.92
        const yaw = (i - (n - 1) / 2) * 0.1
        cans.push(new THREE.CylinderGeometry(0.4, 0.27, 0.45, 12).rotateX(Math.PI / 2 + 0.12).rotateY(yaw).translate(x, y, 0.05))
        glass.push(new THREE.CircleGeometry(0.37, 14).rotateX(0.12).rotateY(yaw).translate(x + Math.sin(yaw) * 0.25, y - 0.03, 0.3))
      }
    })
    frame.push(new THREE.BoxGeometry(0.14, 5, 0.14).translate(-1.4, 0, -0.2), new THREE.BoxGeometry(0.14, 5, 0.14).translate(1.4, 0, -0.2))
    return { cans: mergeGeometries(cans)!, glass: mergeGeometries(glass)!, frame: mergeGeometries(frame)! }
  }, [])
  // torre de reticulado: cuatro montantes que se angostan hacia arriba, anillos y diagonales (fotos)
  const mast = useMemo(() => {
    const g: THREE.BufferGeometry[] = []
    const strut = (a: THREE.Vector3, b: THREE.Vector3, w: number) => {
      const len = a.distanceTo(b)
      const box = new THREE.BoxGeometry(w, len, w)
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())
      box.applyQuaternion(q).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
      g.push(box.toNonIndexed())
    }
    const half = (y: number) => 1.25 - (0.75 * y) / TOWER_H
    const corner = (y: number, k: number) => new THREE.Vector3((k === 0 || k === 3 ? -1 : 1) * half(y), y, (k < 2 ? -1 : 1) * half(y))
    for (let k = 0; k < 4; k++) strut(corner(0, k), corner(TOWER_H, k), 0.16)
    const step = 2.4
    for (let y = 0; y < TOWER_H - 0.1; y += step) {
      for (let k = 0; k < 4; k++) {
        const k2 = (k + 1) % 4
        strut(corner(y, k), corner(y, k2), 0.07)
        strut(corner(y, k), corner(Math.min(TOWER_H, y + step), k2), 0.05)
      }
    }
    return mergeGeometries(g)!
  }, [])
  useFrame(() => {
    const n = 1 - day.value
    lampMat.color.setScalar(0.75 + 2.2 * n)
    starMat.opacity = 0.85 * n
    hazeMat.opacity = 0.16 * n
  })
  return (
    <group>
      {TOWERS.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, Math.atan2(-x, -z), 0]}>
          <mesh geometry={mast} castShadow raycast={noRay}>
            <meshStandardMaterial color="#9aa1a6" roughness={0.6} metalness={0.5} />
          </mesh>
          {/* dado de hormigón de la base */}
          <mesh position={[0, 0.4, 0]} raycast={noRay}>
            <boxGeometry args={[3, 0.8, 3]} />
            <meshStandardMaterial color="#8e8f8c" roughness={0.9} />
          </mesh>
          <group position={[0, TOWER_H + 1.4, 0.3]} rotation={[0.35, 0, 0]}>
            <mesh geometry={head.cans} raycast={noRay}>
              <meshStandardMaterial color="#2b3138" roughness={0.5} metalness={0.4} />
            </mesh>
            <mesh geometry={head.frame} raycast={noRay}>
              <meshStandardMaterial color="#4a525b" roughness={0.6} metalness={0.4} />
            </mesh>
            <mesh geometry={head.glass} material={lampMat} raycast={noRay} />
          </group>
          <mesh position={[0, TOWER_H - 1.4, 0]} raycast={noRay}>
            <boxGeometry args={[5, 0.12, 1.6]} />
            <meshStandardMaterial color="#59626b" />
          </mesh>
          <sprite position={[0, TOWER_H + 1, 1]} scale={[20, 20, 1]} material={starMat} raycast={noRay} />
          <sprite position={[0, TOWER_H - 1, 2]} scale={[62, 46, 1]} material={hazeMat} raycast={noRay} />
        </group>
      ))}
    </group>
  )
}

/* ============================ pantalla sobre Preferencial ============================ */
function BigScreen() {
  const matchId = useTicketStore((s) => s.matchId)
  const mode = useTicketStore((s) => s.mode)
  const match = MATCHES.find((m) => m.id === matchId)!
  const screen = useMemo(() => createScreen(), [])
  const strip = useMemo(() => signTexture(1024, 90, '#0d1116', [{ t: `${SPONSORS[0]}   ·   ${SPONSORS[2]}   ·   ${SPONSORS[1]}`, size: 60, y: 47, color: '#ffffff' }]), [])
  const t = useRef({ t: 0, last: -1 })
  const info = useMemo(
    () =>
      mode === 'partido'
        ? { title: 'BELGRANO', rival: match.rivalShort, sub: `${match.date} · ${match.time} hs`, comp: match.competition.toUpperCase() }
        : { title: 'BELGRANO', rival: mode === 'abono' ? 'ABONOS' : 'SOCIOS', sub: 'socios.belgrano.com.ar', comp: 'CLUB ATLÉTICO BELGRANO' },
    [match, mode],
  )
  useFrame((_, dt) => {
    const s = t.current
    s.t += Math.min(dt, 0.1)
    // 12 cuadros por segundo alcanzan para las placas
    if (s.t - s.last > 0.083) {
      s.last = s.t
      screen.draw(s.t, info)
    }
  })
  const z = RING.zS + rowD(PREF, 25)
  // reticulado trasero
  const truss = useMemo(() => {
    const g: THREE.BufferGeometry[] = []
    for (let x = -6; x <= 6; x += 2) g.push(new THREE.BoxGeometry(0.14, 8, 0.14).translate(x, 3.4, -1.6))
    for (let y = 0; y <= 7; y += 1.75) g.push(new THREE.BoxGeometry(12.4, 0.12, 0.12).translate(0, y, -1.6))
    for (let x = -6; x < 6; x += 2) g.push(new THREE.BoxGeometry(0.1, 8.1, 0.1).rotateZ(x % 4 ? 0.25 : -0.25).translate(x + 1, 3.4, -1.6))
    for (const x of [-5.4, -1.8, 1.8, 5.4]) g.push(new THREE.BoxGeometry(0.5, 5.4, 0.5).translate(x, -1.9, -0.6))
    return mergeGeometries(g)!
  }, [])
  return (
    // corrida hacia Cuellar, a un tercio del largo de la tribuna (dron del usuario)
    <group position={[12, PREF_Y + 1.9, z]} rotation={[0, Math.PI, 0]}>
      <mesh position={[0, 3.4, -0.5]} castShadow raycast={noRay}>
        <boxGeometry args={[14.2, 7.6, 0.9]} />
        <meshStandardMaterial color="#0c1015" roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh geometry={truss} castShadow raycast={noRay}>
        <meshStandardMaterial color="#4a5560" roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh position={[0, 3.4, 0]} raycast={noRay}>
        <planeGeometry args={[13.6, 6.8]} />
        <meshBasicMaterial map={screen.tex} toneMapped={false} color={new THREE.Color(1.15, 1.15, 1.15)} />
      </mesh>
      <mesh position={[0, -0.75, 0]} raycast={noRay}>
        <planeGeometry args={[13.6, 1.15]} />
        <meshStandardMaterial map={strip} emissiveMap={strip} emissive="#ffffff" emissiveIntensity={0.35} />
      </mesh>
    </group>
  )
}

export function Exterior() {
  return (
    <group>
      <SouthBuilding />
      <SouthEast />
      <SouthWest />
      <West />
      <Cuellar />
      <North />
      <LightTowers />
      <BigScreen />
    </group>
  )
}
