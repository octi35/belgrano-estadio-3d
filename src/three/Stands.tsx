import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SECTORS, northS, rowD, rowY, rowsAt, southS, type Sector } from '../data/stadium'
import { eventKey, occupancy, seatsOf, useTicketStore } from '../store/useTicketStore'
import { cutProfile, layoutAisles, loftProfile, loftU, ribbon, ringPoint, tierProfile } from './ring'
import { premiumSeat, standardSeat } from './seatGeometry'
import { Crowd } from './Crowd'
import { plainTerrace, popularMural, preferencialMural } from './textures'
import { mood, seatMaterial } from './mood'

const COL = {
  avail: new THREE.Color('#ff7a2e').multiplyScalar(1.35),
  occ: new THREE.Color('#1b2633'),
  sel: new THREE.Color('#ffffff').multiplyScalar(2.2),
  hov: new THREE.Color('#ffd166').multiplyScalar(1.8),
}

const WHITE = new THREE.Color('#ffffff')
const celeste = new THREE.Color('#58b2e2')

/** Color de las gradas de cada sector (Cuellar Baja y la platea baja están pintadas de celeste). */
const STEP: Record<string, string> = {
  heredia: '#4b8fdc',
  palcos: '#8a6a48',
  superceleste: '#55616d',
  celestecentral: '#55616d',
  celestelateral: '#55616d',
  cuellarbaja: '#7f868d',
  cuellaralta: '#cfe3ef',
}

const AISLE = new THREE.MeshStandardMaterial({ color: '#434c56', roughness: 0.95 })
/** Cuellar: escaleras de hormigón oscuro, como en las fotos */
const AISLE_LIGHT = new THREE.MeshStandardMaterial({ color: '#3f454c', roughness: 0.95 })
const RAIL = new THREE.MeshStandardMaterial({ color: '#39424c', roughness: 0.5, metalness: 0.4 })
/** Paravalanchas de la Popular: caños oscuros, como en las fotos */
const BARRIER = new THREE.MeshStandardMaterial({ color: '#1e2730', roughness: 0.5, metalness: 0.3 })
/** Preferencial: escaleras de hormigón gris sin pintar */
const STAIR_PREF = new THREE.MeshStandardMaterial({ color: '#7f8a92', roughness: 0.95 })

function boxes(list: { x: number; y: number; z: number; yaw: number; s: [number, number, number] }[], mat: THREE.Material) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, list.length)
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const up = new THREE.Vector3(0, 1, 0)
  list.forEach((b, i) => mesh.setMatrixAt(i, m.compose(new THREE.Vector3(b.x, b.y, b.z), q.setFromAxisAngle(up, b.yaw), new THREE.Vector3(...b.s))))
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  mesh.raycast = () => undefined
  return mesh
}

/** Escaleras oscuras, barandas de pasillo y paravalanchas. */
function StandDetails({ sector }: { sector: Sector }) {
  const meshes = useMemo(() => {
    const out: THREE.InstancedMesh[] = []
    const aisles = layoutAisles(sector)
    if (aisles.length)
      out.push(
        boxes(
          aisles.flatMap((a) => [
            { x: a.x, y: a.y + 0.03, z: a.z, yaw: a.yaw, s: [a.w, 0.06, a.d] as [number, number, number] },
            { x: a.x + Math.sin(a.yaw) * a.d * 0.46, y: a.y + a.h * 0.25, z: a.z + Math.cos(a.yaw) * a.d * 0.46, yaw: a.yaw, s: [a.w, a.h * 0.5, 0.3] as [number, number, number] },
          ]),
          sector.id.startsWith('cuellar') ? AISLE_LIGHT : sector.id === 'preferencial' ? STAIR_PREF : AISLE,
        ),
      )
    // baranda a lo largo del corredor
    const rails: Parameters<typeof boxes>[0] = []
    const t = sector.tier
    for (const b of sector.blocks) {
      const row = t.walk && b.row1 > t.walk.row && b.row0 <= t.walk.row ? t.walk.row : null
      if (row === null) continue
      const d = rowD(t, row) + 0.04
      const y = rowY(t, row)
      const n = 90
      for (let i = 0; i < n; i++) {
        const p = ringPoint(b.s0 + ((b.s1 - b.s0) * i) / n, d)
        const p2 = ringPoint(b.s0 + ((b.s1 - b.s0) * (i + 1)) / n, d)
        const len = Math.hypot(p2.x - p.x, p2.z - p.z)
        const yaw = Math.atan2(-(p2.z - p.z), p2.x - p.x)
        for (const h of [0.55, 0.95]) rails.push({ x: (p.x + p2.x) / 2, y: y + h, z: (p.z + p2.z) / 2, yaw, s: [len + 0.02, 0.05, 0.05] })
        rails.push({ x: p.x, y: y + 0.5, z: p.z, yaw, s: [0.06, 1, 0.06] })
      }
    }
    if (rails.length) out.push(boxes(rails, RAIL))
    // paravalanchas en las gradas de pie y en la alta
    if (sector.id === 'popular' || sector.id === 'cuellaralta') {
      const bars: Parameters<typeof boxes>[0] = []
      const b = sector.blocks[0]
      for (let row = 3; row < b.row1 - 1; row += 4) {
        const n = 16
        for (let i = 0; i < n; i++) {
          const s = b.s0 + ((b.s1 - b.s0) * (i + (row % 8 ? 0.3 : 0.7))) / n
          const d = rowD(t, row) + 0.12
          const p = ringPoint(s, d)
          if ((sector.vomits ?? []).some((v) => row >= v.row - 1 && row < v.row + v.rows && Math.hypot(ringPoint(v.s, d).x - p.x, ringPoint(v.s, d).z - p.z) < 3.6)) continue
          const yaw = Math.atan2(-p.nx, -p.nz)
          const y = rowY(t, row)
          for (const h of [0.6, 1.05]) bars.push({ x: p.x, y: y + h, z: p.z, yaw, s: [2.6, 0.06, 0.06] })
          for (const k of [-1.28, 1.28]) bars.push({ x: p.x + Math.cos(yaw) * k, y: y + 0.52, z: p.z - Math.sin(yaw) * k, yaw, s: [0.07, 1.05, 0.07] })
        }
      }
      out.push(boxes(bars, sector.id === 'popular' ? BARRIER : RAIL))
    }
    return out
  }, [sector])
  return (
    <>
      {meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </>
  )
}

/** Bocas de acceso: hueco oscuro con muretes blancos sobre la pendiente de la grada. */
function Vomits({ sector }: { sector: Sector }) {
  const { dark, wall } = useMemo(() => {
    const dark: THREE.BufferGeometry[] = []
    const wall: THREE.BufferGeometry[] = []
    const t = sector.tier
    // en Cuellar las bocas son cajones altos de hormigón claro
    const tall = sector.id.startsWith('cuellar') ? 1.25 : 0.8
    for (const v of sector.vomits ?? []) {
      const p0 = ringPoint(v.s, rowD(t, v.row))
      const p1 = ringPoint(v.s, rowD(t, v.row + v.rows))
      const y0 = rowY(t, v.row)
      const y1 = rowY(t, v.row + v.rows)
      const run = Math.hypot(p1.x - p0.x, p1.z - p0.z)
      const yaw = Math.atan2(p0.nx, p0.nz)
      const place = (g: THREE.BufferGeometry) => g.rotateY(yaw).translate(p0.x, y0, p0.z)
      const slope = Math.atan2(y1 - y0, run)
      const len = Math.hypot(y1 - y0, run)
      // local: +z hacia afuera (sube), x a lo largo de la tribuna
      dark.push(place(new THREE.PlaneGeometry(v.width, len).rotateX(-Math.PI / 2 - slope).translate(0, (y1 - y0) / 2 + 0.22, run / 2)))
      for (const sx of [-1, 1]) {
        const g = new THREE.BoxGeometry(0.25, tall, len).rotateX(-slope).translate((sx * v.width) / 2, (y1 - y0) / 2 + tall * 0.45, run / 2)
        wall.push(place(g))
      }
      wall.push(place(new THREE.BoxGeometry(v.width + 0.2, 1.2, 0.2).translate(0, y1 - y0 + 0.4, run)))
    }
    return { dark: dark.length ? mergeGeometries(dark)! : null, wall: wall.length ? mergeGeometries(wall)! : null }
  }, [sector])
  if (!dark || !wall) return null
  return (
    <group>
      <mesh geometry={dark} raycast={() => null}>
        <meshStandardMaterial color="#0a0e13" roughness={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={wall} raycast={() => null} receiveShadow>
        <meshStandardMaterial color={sector.id.startsWith('cuellar') ? '#c3cad0' : '#93a9b8'} roughness={0.9} />
      </mesh>
    </group>
  )
}

/** Contorno encendido del sector elegido cuando no tiene butacas (el mural queda con sus colores reales). */
function Outline({ sector }: { sector: Sector }) {
  const geo = useMemo(() => {
    const t = sector.tier
    return mergeGeometries(
      sector.blocks.flatMap((b) => [
        ribbon(b.s0, b.s1, rowD(t, b.row0) - 0.08, rowY(t, b.row0) - 0.02, rowY(t, b.row0) + 0.22, 1),
        ribbon(b.s0, b.s1, rowD(t, b.row1 - 1) + t.rowDepth - 0.06, rowY(t, b.row1 - 1) + 0.85, rowY(t, b.row1 - 1) + 1.2, 1),
      ]),
    )!
  }, [sector])
  return (
    <mesh geometry={geo} raycast={() => null}>
      <meshBasicMaterial color={new THREE.Color('#ff7a2e').multiplyScalar(2.2)} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  )
}

function SectorMesh({ sector }: { sector: Sector }) {
  const seatsRef = useRef<THREE.InstancedMesh>(null)
  const stepsMat = useRef<THREE.MeshStandardMaterial>(null)

  const phase = useTicketStore((s) => s.phase)
  const sectorId = useTicketStore((s) => s.sectorId)
  const hovered = useTicketStore((s) => s.hovered)
  const hoveredSeat = useTicketStore((s) => s.hoveredSeat)
  const mode = useTicketStore((s) => s.mode)
  const matchId = useTicketStore((s) => s.matchId)
  const people = useTicketStore((s) => s.people)
  const viewSeat = useTicketStore((s) => s.viewSeat)

  const terrace = sector.blocks.every((b) => b.terrace)
  const numbered = sector.seating === 'numbered'
  const focused = sectorId === sector.id && phase !== 'overview'

  // Popular y Preferencial: pisadas y frentes con dibujos distintos (como están pintadas)
  const split = sector.id === 'popular' || sector.id === 'preferencial'
  const steps = useMemo(() => {
    const geos = sector.blocks.map((b) => {
      const prof = tierProfile(sector.tier, b.row0, b.row1)
      if (!sector.taper) return loftProfile(prof, b.s0, b.s1, true, split)
      return loftProfile((s) => cutProfile(sector.tier, prof, rowsAt(sector, s)), b.s0, b.s1, true, split, 30)
    })
    return geos.length === 1 ? geos[0] : mergeGeometries(geos)!
  }, [sector, split])

  const stepsMaterial = useMemo(() => {
    const t = sector.tier
    const b = sector.blocks[0]
    const prof = tierProfile(t, b.row0, b.row1)
    const uAt = (x: number) => loftU(prof, b.s0, b.s1, sector.id === 'popular' ? northS(x) : southS(x))
    const vWalk = (): [number, number] => {
      const yMin = prof[1][1]
      const yTop = Math.max(...prof.map((q) => q[1]))
      const v = (y: number) => 0.5 + (0.5 * (y - yMin)) / (yTop - yMin)
      return [v(rowY(t, t.walk!.row - 1)), v(rowY(t, t.walk!.row))]
    }
    const yMin = prof[1][1]
    const yTop = Math.max(...prof.map((q) => q[1]))
    const dMin = Math.min(...prof.map((q) => q[0]))
    const dMax = Math.max(...prof.map((q) => q[0]))
    const vRiser = (r: number) => 0.5 + (0.5 * (rowY(t, r) + t.rowRise * 0.5 - yMin)) / (yTop - yMin)
    const vTread = (r: number) => (0.5 * (rowD(t, r) + t.rowDepth / 2 - dMin)) / (dMax - dMin)
    const map =
      sector.id === 'popular'
        ? popularMural(uAt, sector.rows, vRiser, vTread)
        : sector.id === 'preferencial'
          ? preferencialMural(uAt, sector.rows, t.walk!.row, vWalk(), vRiser, vTread)
          : terrace
            ? plainTerrace(sector.rows)
            : null
    return new THREE.MeshStandardMaterial({
      color: map && sector.render === 'terrace' ? '#ffffff' : STEP[sector.id],
      map,
      roughness: 0.9,
      side: THREE.DoubleSide,
      emissive: '#000000',
      emissiveIntensity: 0,
      // el mural también se tiñe al resaltar
      ...(map ? { emissiveMap: map } : {}),
    })
  }, [sector.id, sector.render, sector.rows, terrace])
  const baseStep = useMemo(() => stepsMaterial.color.clone(), [stepsMaterial])

  const seats = useMemo(() => (terrace ? [] : seatsOf(sector.id)), [sector.id, terrace])
  const seatGeo = useMemo(() => (sector.render === 'premium' ? premiumSeat(sector.seatWidth) : standardSeat(sector.seatWidth)), [sector])
  const seatMat = useMemo(() => seatMaterial(sector.render === 'premium' ? 0.7 : 0.5), [sector.render])
  const baseColors = useMemo(() => {
    // Cuellar Alta: butacas casi blancas, como en la foto actual
    const base = new THREE.Color(sector.id === 'cuellaralta' ? '#c4e2f3' : sector.color)
    return seats.map((_, i) => base.clone().multiplyScalar(0.92 + ((i * 7919) % 13) / 100))
  }, [seats, sector.color, sector.id])

  useLayoutEffect(() => {
    const mesh = seatsRef.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const up = new THREE.Vector3(0, 1, 0)
    const one = new THREE.Vector3(1, 1, 1)
    seats.forEach((s, i) => {
      q.setFromAxisAngle(up, s.yaw)
      m.compose(new THREE.Vector3(s.x, s.y, s.z), q, one)
      mesh.setMatrixAt(i, m)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (!mesh.instanceColor) {
      const arr = new Float32Array(seats.length * 3)
      baseColors.forEach((c, i) => c.toArray(arr, i * 3))
      mesh.instanceColor = new THREE.InstancedBufferAttribute(arr, 3)
      seatMat.needsUpdate = true
    }
    mesh.computeBoundingSphere()
  }, [seats, baseColors, seatMat])

  // colores por estado
  useEffect(() => {
    const mesh = seatsRef.current
    if (!mesh || !seats.length) return
    const occ = numbered ? occupancy(sector.id, eventKey(mode, matchId)) : null
    const selected = new Set(people.map((p) => p.seat).filter((v): v is number => v !== undefined))
    const isHover = hovered === sector.id && !focused
    const dim = sectorId !== null && phase !== 'overview' && !focused
    const tmp = new THREE.Color()
    for (let i = 0; i < seats.length; i++) {
      if (focused && phase === 'seat') {
        // vista desde la butaca: colores reales, solo la propia butaca marcada
        if (occ && (i === viewSeat || selected.has(i))) tmp.copy(COL.sel)
        else tmp.copy(baseColors[i])
      } else if (focused) {
        if (occ) {
          if (selected.has(i) || i === viewSeat) tmp.copy(COL.sel)
          else if (occ[i]) tmp.copy(COL.occ)
          else if (i === hoveredSeat) tmp.copy(COL.hov)
          else tmp.copy(COL.avail)
        } else tmp.copy(COL.avail)
      } else if (isHover) tmp.copy(baseColors[i]).lerp(WHITE, 0.3).multiplyScalar(1.5)
      else if (dim) tmp.copy(baseColors[i]).multiplyScalar(0.75)
      else tmp.copy(baseColors[i])
      mesh.setColorAt(i, tmp)
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [seats, baseColors, focused, hovered, sectorId, phase, mode, matchId, people, hoveredSeat, numbered, sector.id, viewSeat])

  // gradas sin butacas: resaltado por emisión
  useFrame(() => {
    const m = stepsMat.current
    if (!m) return
    if (seatsRef.current) {
      const p = useTicketStore.getState().phase
      // en la vista general las butacas quedan debajo del público: no hace falta dibujarlas
      seatsRef.current.visible = numbered || !useTicketStore.getState().crowd || (useTicketStore.getState().sectorId === sector.id && p !== 'overview')
    }
    const isHover = hovered === sector.id && !focused
    const phase = useTicketStore.getState().phase
    const inStand = focused && phase === 'stand'
    const target = isHover ? 0.35 : inStand && terrace ? 0.1 : 0
    const color = focused ? COL.avail : celeste
    m.emissive.lerp(color, 0.2)
    m.emissiveIntensity += (target * (0.6 + 0.4 * (1 - mood.value)) - m.emissiveIntensity) * 0.15
    // al resaltar, oscurecemos apenas la pintura para que el naranja se lea sin tapar el mural
    // con público, el piso casi no se ve: lo bajamos para que no asome como franjas claras
    const base = inStand || !useTicketStore.getState().crowd ? 1 : 0.42
    m.color.r += (baseStep.r * base - m.color.r) * 0.15
    m.color.g += (baseStep.g * base - m.color.g) * 0.15
    m.color.b += (baseStep.b * base - m.color.b) * 0.15
  })

  /* ---------- interacción ---------- */
  const st = useTicketStore.getState
  /** Butaca bajo el puntero: la propia si ya está elegida; si no, la libre más cercana (las butacas son chicas). */
  const pickSeat = (e: ThreeEvent<PointerEvent | MouseEvent>): number => {
    const s = st()
    if (e.object === seatsRef.current && e.instanceId !== undefined && s.people.some((p) => p.seat === e.instanceId)) return e.instanceId
    const occ = occupancy(sector.id, eventKey(s.mode, s.matchId))
    const taken = new Set(s.people.map((p) => p.seat))
    let best = -1
    let bestD = 1.4 * 1.4
    seats.forEach((seat, i) => {
      if (occ[i] || taken.has(i)) return
      const d = (seat.x - e.point.x) ** 2 + (seat.y + 0.5 - e.point.y) ** 2 + (seat.z - e.point.z) ** 2
      if (d < bestD) {
        bestD = d
        best = i
      }
    })
    return best
  }
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const s = st()
    if (s.phase === 'seat' || s.phase === 'checkout' || s.phase === 'ticket') return
    if (s.sectorId === sector.id && s.phase === 'stand') {
      if (!numbered) return
      const i = pickSeat(e)
      if (s.hoveredSeat !== (i < 0 ? null : i)) s.setHoveredSeat(i < 0 ? null : i)
      document.body.style.cursor = i < 0 ? 'default' : 'pointer'
      return
    }
    s.setHover(sector.id, { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY })
    document.body.style.cursor = 'pointer'
  }
  const onOut = () => {
    const s = st()
    if (s.hovered === sector.id) s.setHover(null)
    if (s.hoveredSeat !== null && s.sectorId === sector.id) s.setHoveredSeat(null)
    document.body.style.cursor = 'default'
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > 6) return
    const s = st()
    if (s.phase === 'seat' || s.phase === 'checkout' || s.phase === 'ticket') return
    if (s.sectorId === sector.id && s.phase === 'stand') {
      if (!numbered) return
      const i = pickSeat(e)
      if (i >= 0) s.toggleSeat(i)
      return
    }
    s.focusSector(sector.id)
  }

  const noRay = () => null
  return (
    <group>
      <mesh geometry={steps} onPointerMove={onMove} onPointerOut={onOut} onClick={onClick} castShadow receiveShadow>
        <primitive object={stepsMaterial} ref={stepsMat} attach="material" />
      </mesh>
      {seats.length > 0 && (
        <instancedMesh
          ref={seatsRef}
          args={[seatGeo, seatMat, seats.length]}
          {...(numbered ? { onPointerMove: onMove, onPointerOut: onOut, onClick } : { raycast: noRay })}
          frustumCulled={false}
          receiveShadow
        />
      )}
      <Vomits sector={sector} />
      <StandDetails sector={sector} />
      {terrace && focused && phase === 'stand' && <Outline sector={sector} />}
      <Crowd sector={sector} />
    </group>
  )
}

export function Stands() {
  return (
    <group>
      {SECTORS.map((s) => (
        <SectorMesh key={s.id} sector={s} />
      ))}
    </group>
  )
}
