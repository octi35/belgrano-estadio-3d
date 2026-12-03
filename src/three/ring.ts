import * as THREE from 'three'
import { RING, rowD, rowY, rowsAt, type Block, type Sector, type Tier } from '../data/stadium'

const { hx, zN, zS, rSW, rNW, eastHalf, nE } = RING
const D2R = Math.PI / 180
/** Los codos del Villagra son facetados (tramos rectos), no curvas perfectas. */
const CURVE = 6

/** Punto del perímetro en la posición s ∈ [0,8) desplazado d metros hacia afuera. */
export function ringPoint(s: number, d: number): { x: number; z: number; nx: number; nz: number } {
  let seg = Math.floor(s)
  let f = s - seg
  if (seg >= 8) { seg = 7; f = 1 }
  // s < 0: el lado norte sigue derecho hacia el oeste (la Popular es más ancha que el anillo)
  if (seg < 0) { seg = 0; f = s }
  const lerp = (a: number, b: number) => a + (b - a) * f
  const arc = (cx: number, cz: number, r: number, a0: number, a1: number) => {
    const a = lerp(a0, a1) * D2R
    const nx = Math.cos(a)
    const nz = Math.sin(a)
    return { x: cx + nx * (r + d), z: cz + nz * (r + d), nx, nz }
  }
  switch (seg) {
    case 0: return { x: lerp(-hx + rNW, hx + nE), z: -zN - d, nx: 0, nz: -1 }
    case 1: {
      // esquina NE abierta (sin tribuna): tramo recto entre la punta de la Popular y el arranque de Cuellar
      const nx = f
      const nz = f - 1
      const k = Math.hypot(nx, nz)
      return { x: lerp(hx + nE, hx + d), z: lerp(-zN - d, -eastHalf), nx: nx / k, nz: nz / k }
    }
    case 2: return { x: hx + d, z: lerp(-eastHalf, eastHalf), nx: 1, nz: 0 }
    case 3: {
      // esquina SE abierta: tramo recto del final de Cuellar al arranque de la Preferencial
      // (antes era un arco centrado en zS y la punta sur de Cuellar quedaba despegada)
      const nx = 1 - f
      const nz = f
      const k = Math.hypot(nx, nz)
      return { x: lerp(hx + d, hx + 3), z: lerp(eastHalf, zS + d), nx: nx / k, nz: nz / k }
    }
    case 4: return { x: lerp(hx + 3, -hx + rSW), z: zS + d, nx: 0, nz: 1 }
    case 5: return arc(-hx + rSW, zS - rSW, rSW, 90, 180)
    case 6: return { x: -hx - d, z: lerp(zS - rSW, -zN + rNW), nx: -1, nz: 0 }
    default: return arc(-hx + rNW, -zN + rNW, rNW, 180, 270)
  }
}

/** Valores de s para muestrear un tramo: pocos en rectas, muchos en curvas. */
export function sampleS(s0: number, s1: number, curveSteps = CURVE, straightSteps = 1): number[] {
  const out: number[] = [s0]
  let seg = Math.floor(s0)
  while (seg < s1) {
    const a = Math.max(s0, seg)
    const b = Math.min(s1, seg + 1)
    const curved = seg % 2 === 1
    const n = curved ? Math.max(2, Math.ceil(curveSteps * (b - a))) : Math.max(1, Math.ceil(straightSteps * (b - a)))
    for (let i = 1; i <= n; i++) out.push(a + ((b - a) * i) / n)
    seg++
  }
  // dedupe
  return out.filter((v, i) => i === 0 || Math.abs(v - out[i - 1]) > 1e-6)
}

/** Perfil (d, y) de la grada: polígono cerrado. */
export function tierProfile(t: Tier, row0: number, row1: number): [number, number][] {
  const p: [number, number][] = []
  const dStart = rowD(t, row0)
  const yStart = rowY(t, row0)
  const bottom = t.frontDrop ? yStart - t.frontDrop : 0
  if (t.walk && row0 === t.walk.row && row0 > 0) {
    // el bloque arranca detrás del pasillo: incluye el piso del corredor
    const yw = rowY(t, row0 - 1)
    p.push([dStart - t.walk.width, bottom], [dStart - t.walk.width, yw], [dStart, yw])
  } else p.push([dStart, bottom])
  p.push([dStart, yStart])
  for (let i = row0; i < row1; i++) {
    const last = i === row1 - 1
    const dEnd = last ? rowD(t, i) + t.rowDepth : rowD(t, i + 1)
    p.push([dEnd, rowY(t, i)])
    if (!last) p.push([dEnd, rowY(t, i + 1)])
  }
  const dBack = rowD(t, row1 - 1) + t.rowDepth
  const yTop = rowY(t, row1 - 1)
  // respaldo/baranda trasera (solo si es el fondo de la tribuna)
  const back = t.walk && row1 === t.walk.row ? 0 : 1.1
  if (back) p.push([dBack, yTop + back], [dBack + 0.3, yTop + back])
  // bandeja alta: losa inclinada (se ve el voladizo por debajo); el resto llega al piso
  p.push([back ? dBack + 0.3 : dBack, t.frontDrop ? yTop - 1.3 : 0])
  return p
}

/** Extruye un perfil (d,y) a lo largo del perímetro → geometría con caras planas. */
export type Profile = [number, number][]

/**
 * Recorta el perfil de una grada a `n` filas (fraccionario): los escalones de más atrás se pliegan sobre
 * la nueva espalda, que lleva su baranda. Mantiene la cantidad de puntos para poder interpolar a lo largo.
 */
export function cutProfile(t: Tier, profile: Profile, n: number): Profile {
  const dCut = rowD(t, n) + 0.001
  const yTop = rowY(t, Math.max(0, Math.ceil(n) - 1))
  return profile.map(([d, y], i) => {
    if (i === profile.length - 1) return [Math.min(d, dCut + 0.3), y]
    if (d <= dCut) return [d, y]
    return [dCut, Math.min(y, yTop + 1.1)]
  })
}

export function loftProfile(
  profileIn: Profile | ((s: number) => Profile),
  s0: number,
  s1: number,
  closed = true,
  split = false,
  steps?: number,
): THREE.BufferGeometry {
  const profAt = typeof profileIn === 'function' ? profileIn : () => profileIn
  const profile = profAt(s0)
  const ss = sampleS(s0, s1, steps)
  const pos: number[] = []
  const uv: number[] = []
  const n = profile.length
  const edges = closed ? n : n - 1
  // UV para murales: u a lo largo, v sube con la grada (como se ve desde la cancha)
  const dMin = Math.min(...profile.map((q) => q[0]))
  const yMin = profile[1][1]
  const H = (d: number, y: number) => (d - dMin) * 0.5 + y - yMin
  const top = profile.reduce((m, [d, y]) => Math.max(m, H(d, y)), 0.01)
  // modo split: v de 0 a 0,5 = pisadas (se ven desde arriba), de 0,5 a 1 = frentes (se ven desde la cancha)
  const dMax = Math.max(...profile.map((q) => q[0]))
  const yTop = Math.max(...profile.map((q) => q[1]))
  const vOf = (da: number, ya: number, db: number, yb: number): [number, number] => {
    if (!split) return [H(da, ya) / top, H(db, yb) / top]
    if (Math.abs(ya - yb) < 1e-4) {
      const v = (d: number) => (0.5 * (d - dMin)) / Math.max(0.01, dMax - dMin)
      return [v(da), v(db)]
    }
    const v = (y: number) => 0.5 + (0.5 * Math.max(0, y - yMin)) / Math.max(0.01, yTop - yMin)
    return [v(ya), v(yb)]
  }
  const L: number[] = [0]
  for (let j = 1; j < ss.length; j++) {
    const a = ringPoint(ss[j - 1], (dMin + profile[n - 1][0]) / 2)
    const b = ringPoint(ss[j], (dMin + profile[n - 1][0]) / 2)
    L.push(L[j - 1] + Math.hypot(a.x - b.x, a.z - b.z))
  }
  const total = L[L.length - 1]
  for (let j = 0; j < ss.length - 1; j++) {
    for (let k = 0; k < edges; k++) {
      const P0 = profAt(ss[j])
      const P1 = profAt(ss[j + 1])
      const [da, ya] = P0[k]
      const [db, yb] = P0[(k + 1) % n]
      const [da1, ya1] = P1[k]
      const [db1, yb1] = P1[(k + 1) % n]
      const a0 = ringPoint(ss[j], da)
      const b0 = ringPoint(ss[j], db)
      const a1 = ringPoint(ss[j + 1], da1)
      const b1 = ringPoint(ss[j + 1], db1)
      pos.push(a0.x, ya, a0.z, a1.x, ya1, a1.z, b0.x, yb, b0.z)
      pos.push(b0.x, yb, b0.z, a1.x, ya1, a1.z, b1.x, yb1, b1.z)
      const u0 = L[j] / total
      const u1 = L[j + 1] / total
      const [va, vb] = vOf(da, ya, db, yb)
      uv.push(u0, va, u1, va, u0, vb, u0, vb, u1, va, u1, vb)
    }
  }
  // tapas laterales
  const tris = THREE.ShapeUtils.triangulateShape(profile.map(([d, y]) => new THREE.Vector2(d, y)), [])
  for (const sEnd of [s0, s1]) {
    const P = profAt(sEnd)
    for (const [i0, i1, i2] of tris) {
      for (const i of [i0, i1, i2]) {
        const [d, y] = P[i]
        const p = ringPoint(sEnd, d)
        pos.push(p.x, y, p.z)
        uv.push(0.002, 0.002)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}

/** Coordenada u (0..1) que loftProfile asigna a la posición s, para ubicar dibujos en los murales. */
export function loftU(profile: [number, number][], s0: number, s1: number, s: number): number {
  const ss = sampleS(s0, s1)
  const dMid = (Math.min(...profile.map((q) => q[0])) + profile[profile.length - 1][0]) / 2
  let total = 0
  let at = 0
  for (let j = 1; j < ss.length; j++) {
    const a = ringPoint(ss[j - 1], dMid)
    const b = ringPoint(ss[j], dMid)
    const len = Math.hypot(a.x - b.x, a.z - b.z)
    if (s >= ss[j]) at += len
    else if (s > ss[j - 1]) at += (len * (s - ss[j - 1])) / (ss[j] - ss[j - 1])
    total += len
  }
  return at / total
}

/** Cinta vertical (para carteles/frentes) a lo largo del perímetro, con UV por metro. */
export function ribbon(
  s0: number,
  s1: number,
  dIn: number | ((s: number) => number),
  yBottom: number | ((s: number) => number),
  yTop: number | ((s: number) => number),
  metersPerRepeat: number,
): THREE.BufferGeometry {
  const yBot = typeof yBottom === 'function' ? yBottom : () => yBottom
  const dAt = typeof dIn === 'function' ? dIn : () => dIn
  const yAt = typeof yTop === 'function' ? yTop : () => yTop
  const ss = sampleS(s0, s1, typeof dIn === 'function' ? 24 : undefined)
  const d = dAt(ss[0])
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  let len = 0
  let prev = ringPoint(ss[0], d)
  ss.forEach((s, i) => {
    const p = ringPoint(s, dAt(s))
    len += Math.hypot(p.x - prev.x, p.z - prev.z)
    prev = p
    pos.push(p.x, yBot(s), p.z, p.x, yAt(s), p.z)
    // u crece con s: de izquierda a derecha visto desde la cancha
    uv.push(len / metersPerRepeat, 0, len / metersPerRepeat, 1)
    if (i > 0) {
      const a = (i - 1) * 2
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export interface SeatInfo {
  x: number
  y: number
  z: number
  yaw: number
  row: number // 1 = más cercana a la cancha
  num: number
  block: number
}

const aisleEveryOf = (s: Sector) => (s.stairs ? 999 : s.render === 'premium' ? 99 : s.id === 'cuellaralta' ? 20 : 18)

/** Escalones oscuros de las escaleras: mismo pasillo que dejan las butacas, fila por fila. */
export function layoutAisles(sector: Sector): { x: number; y: number; z: number; yaw: number; d: number; h: number; w: number }[] {
  const out: ReturnType<typeof layoutAisles> = []
  const t = sector.tier
  const w = sector.seatWidth
  const every = aisleEveryOf(sector)
  if (sector.stairs) {
    for (const st of sector.stairs) {
      for (let row = st.row0; row < Math.min(st.row1, Math.floor(rowsAt(sector, st.s))); row++) {
        const p = ringPoint(st.s, rowD(t, row) + t.rowDepth / 2)
        out.push({ x: p.x, y: rowY(t, row), z: p.z, yaw: Math.atan2(-p.nx, -p.nz), d: t.rowDepth, h: t.rowRise, w: st.width })
      }
    }
    return out
  }
  if (every > 90) return out
  for (const b of sector.blocks) {
    for (let row = b.row0; row < b.row1; row++) {
      const dc = rowD(t, row) + t.rowDepth / 2
      const ss = sampleS(b.s0, b.s1)
      const pts = ss.map((s) => ringPoint(s, dc))
      const cum = [0]
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z))
      const L = cum[cum.length - 1]
      for (let k = every - 1; ; k += every) {
        const l = 0.8 + w / 2 + k * w
        if (l > L - 0.8) break
        let seg = 0
        while (seg < cum.length - 2 && cum[seg + 1] < l) seg++
        const f = (l - cum[seg]) / Math.max(1e-6, cum[seg + 1] - cum[seg])
        const a = pts[seg]
        const c = pts[seg + 1]
        const x = a.x + (c.x - a.x) * f
        const z = a.z + (c.z - a.z) * f
        const hole = (sector.vomits ?? []).some((v) => {
          if (row < v.row - 1 || row >= v.row + v.rows) return false
          const h = ringPoint(v.s, dc)
          return Math.abs((x - h.x) * -h.nz + (z - h.z) * h.nx) < v.width / 2 + 0.5
        })
        if (hole) continue
        out.push({ x, y: rowY(t, row), z, yaw: Math.atan2(-a.nx, -a.nz), d: t.rowDepth, h: t.rowRise, w: w * 1.9 })
      }
    }
  }
  return out
}

/** Ubica butacas fila por fila sobre los bloques del sector, dejando pasillos. */
export function layoutSeats(sector: Sector): SeatInfo[] {
  const t = sector.tier
  const out: SeatInfo[] = []
  const w = sector.seatWidth
  const aisleEvery = aisleEveryOf(sector)
  sector.blocks.forEach((b: Block, bi) => {
    for (let row = b.row0; row < b.row1; row++) {
      const dc = rowD(t, row) + t.rowDepth * 0.42
      const y = rowY(t, row)
      const holes = [
        ...(sector.vomits ?? []).filter((v) => row >= v.row - 1 && row < v.row + v.rows).map((v) => ({ s: v.s, w: v.width })),
        ...(sector.stairs ?? []).filter((st) => row >= st.row0 && row < st.row1).map((st) => ({ s: st.s, w: st.width - 0.4 })),
      ].map((v) => ({ ...ringPoint(v.s, dc), half: v.w / 2 + 0.45 }))
      const ss = sampleS(b.s0, b.s1)
      const pts = ss.map((s) => ringPoint(s, dc))
      const cum = [0]
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z))
      const L = cum[cum.length - 1]
      const margin = sector.id === 'palcos' ? 0.14 : 0.8
      let num = 0
      let seg = 0
      for (let k = 0; ; k++) {
        const l = margin + w / 2 + k * w
        if (l > L - margin) break
        if (k % aisleEvery === aisleEvery - 1) continue // pasillo/escalera
        while (seg < cum.length - 2 && cum[seg + 1] < l) seg++
        const f = (l - cum[seg]) / Math.max(1e-6, cum[seg + 1] - cum[seg])
        const a = pts[seg]
        const c = pts[seg + 1]
        const nx = a.nx + (c.nx - a.nx) * f
        const nz = a.nz + (c.nz - a.nz) * f
        const x = a.x + (c.x - a.x) * f
        const z = a.z + (c.z - a.z) * f
        if (holes.some((h) => Math.abs((x - h.x) * -h.nz + (z - h.z) * h.nx) < h.half)) continue
        if (sector.taper && row + 1 > rowsAt(sector, ss[seg] + (ss[seg + 1] - ss[seg]) * f)) continue
        num++
        out.push({
          x,
          y,
          z,
          // la butaca mira hacia la cancha (-normal); el modelo mira a +Z local
          yaw: Math.atan2(-nx, -nz),
          row: row + 1,
          num,
          block: bi,
        })
      }
    }
  })
  return out
}

/** Punto de referencia del sector (centro del bloque principal, fila media). */
export function sectorAnchor(sector: Sector) {
  const main = [...sector.blocks].sort((a, b) => (b.s1 - b.s0) * (b.row1 - b.row0) - (a.s1 - a.s0) * (a.row1 - a.row0))[0]
  // para tramos que incluyen un codo, centramos en la parte recta
  let sMid = (main.s0 + main.s1) / 2
  const segMid = Math.floor(sMid)
  if (segMid % 2 === 1) sMid = segMid === 7 ? 6.5 : segMid === 3 ? 2.5 : segMid - 0.5
  const rowMid = Math.floor((main.row0 + main.row1) / 2)
  const t = sector.tier
  if (sector.anchor !== undefined) sMid = sector.anchor
  const d = rowD(t, rowMid)
  const y = rowY(t, rowMid)
  const p = ringPoint(sMid, d)
  return { x: p.x, y, z: p.z, nx: p.nx, nz: p.nz, s: sMid, rowMid }
}
