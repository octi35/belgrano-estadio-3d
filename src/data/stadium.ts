import { ABONOS, MATCHES, type Category, type PriceByCategory } from './club'

/**
 * Datos del Estadio Julio César Villagra ("El Gigante de Alberdi").
 *
 * Coordenadas: centro de la cancha en el origen, +X = Este (calle Hualfín),
 * -X = Oeste (Arturo Orgaz), -Z = Norte (Costanera / río Suquía), +Z = Sur.
 * Medidas en metros, tomadas de la foto cenital (cancha de 105 × 68 como escala).
 * Cabeceras recalibradas con las fotos de dron del club (2025 y abril 2026) y el contorno de OpenStreetMap:
 * la Popular arranca ~19 m detrás de la línea de fondo (hay un playón de hormigón adelante) y la
 * Preferencial ~12 m, con su fondo a 88 m del centro.
 *
 * Perímetro: las tribunas se apoyan sobre un rectángulo alrededor de la cancha.
 * La posición a lo largo del perímetro es `s` en [0, 8):
 *   0–1 Norte · 1–2 esquina NE (abierta) · 2–3 Este · 3–4 esquina SE (abierta)
 *   4–5 Sur · 5–6 codo SO · 6–7 Oeste · 7–8 codo NO
 */

export const PITCH = { length: 105, width: 68 }
/** Borde interno: medio ancho, línea norte, línea sur, radios de los codos y largo del lado este. */
// hx: los frentes de Heredia y Cuellar quedan a ~7,5 m de las líneas laterales (drones del club y Google Maps)
// rSW: la esquina entre Heredia y la Preferencial es casi en ángulo recto (dron del usuario); lo que se curva es la espalda
export const RING = { hx: 40.5, zN: 70, zS: 61, rSW: 3, rNW: 0.5, eastHalf: 58, nE: -1.9 }

/** s del lado oeste (Heredia) para una z dada. */
export const westS = (z: number) => 6 + (RING.zS - RING.rSW - z) / (RING.zS - RING.rSW + RING.zN - RING.rNW)
/** s del lado este (Cuellar) para una z dada. */
export const eastS = (z: number) => 2 + (z + RING.eastHalf) / (2 * RING.eastHalf)
/** s del lado sur (Preferencial) para una x dada. */
export const southS = (x: number) => 4 + (RING.hx + 3 - x) / (2 * RING.hx + 3 - RING.rSW)
/** s del lado norte (Popular) para una x dada. */
export const northS = (x: number) => (x + RING.hx - RING.rNW) / (2 * RING.hx - RING.rNW + RING.nE)

export type Seating = 'general' | 'standing' | 'numbered'
export type Render = 'seats' | 'premium' | 'terrace'

export interface Tier {
  d0: number // distancia desde el borde interno hasta la primera fila
  y0: number // altura de la primera fila
  rowDepth: number
  rowRise: number
  /** altura del frente (bandeja alta: el frente cuelga por debajo de y0) */
  frontDrop?: number
  /** pasillo longitudinal: antes de la fila `row` hay un corredor de `width` m y un escalón de `rise` m */
  walk?: { row: number; width: number; rise: number }
}

/** Boca de acceso (vomitorio) sobre la grada. */
export interface Vomit {
  s: number
  row: number
  rows: number
  width: number
}

/** Filas que tiene el sector en la posición s (fraccionario si la grada se angosta). */
export function rowsAt(sector: { rows: number; taper?: { s0: number; s1: number; rows1: number } }, s: number) {
  const tp = sector.taper
  if (!tp || s <= tp.s0) return sector.rows
  const f = Math.min(1, (s - tp.s0) / (tp.s1 - tp.s0))
  return sector.rows + (tp.rows1 - sector.rows) * f
}

export const rowD = (t: Tier, row: number) => t.d0 + row * t.rowDepth + (t.walk && row >= t.walk.row ? t.walk.width : 0)
export const rowY = (t: Tier, row: number) => t.y0 + row * t.rowRise + (t.walk && row >= t.walk.row ? t.walk.rise : 0)

export interface Block {
  s0: number
  s1: number
  row0: number // fila inicial (0 = la más cercana a la cancha)
  row1: number // fila final (exclusiva)
  /** grada pintada sin butacas (la gente se ubica sobre el escalón) */
  terrace?: boolean
  /** nombre del sector impreso en la entrada (Platea Celeste: 101–108) */
  label?: string
}

export interface Sector {
  id: string
  name: string
  short: string
  side: string
  seating: Seating
  render: Render
  tier: Tier
  rows: number // filas totales del tier (para la geometría de las gradas)
  blocks: Block[]
  vomits?: Vomit[]
  /** posición s para encuadrar la cámara (si no, el centro del bloque principal) */
  anchor?: number
  /**
   * Escaleras de hormigón en posiciones fijas (en lugar de un pasillo cada 9 m).
   * Lista vacía = grada corrida sin escaleras a la vista.
   */
  stairs?: { s: number; width: number; row0: number; row1: number }[]
  /** la grada se angosta de forma continua: `rows` filas hasta s0 y `rows1` filas en s1 */
  taper?: { s0: number; s1: number; rows1: number }
  seatWidth: number
  capacity: number
  color: string
  note: string
}

// más angosta que antes: con el frente a 41,5 m del centro, la fachada no puede pasar la vereda de Arturo Orgaz
const herediaTier: Tier = { d0: 1.0, y0: 1.1, rowDepth: 0.68, rowRise: 0.4, walk: { row: 10, width: 1.2, rise: 0.9 } }
const cuellarBajaTier: Tier = { d0: 1.6, y0: 1.2, rowDepth: 0.77, rowRise: 0.42 }
const cuellarAltaTier: Tier = { d0: 12.9, y0: 12.3, rowDepth: 0.8, rowRise: 0.55, frontDrop: 1.9 }
/** Palcos de Cuellar: boxes de dos filas en el entrepiso, debajo de la bandeja alta. */
export const PALCOS_TIER: Tier = { d0: 13.55, y0: 7.75, rowDepth: 1.2, rowRise: 0.36, frontDrop: 0.7 }
export const PALCOS_N = 30
export const PALCOS_HALF = 50

/** Bocas de acceso repartidas parejo a lo largo de Cuellar. */
const bocas = (n: number, half: number, row: number, rows: number, width: number): Vomit[] =>
  Array.from({ length: n }, (_, i) => ({ s: eastS(-half + (2 * half * (i + 0.5)) / n), row, rows, width }))

/** Las 8 cuñas de la platea baja de Heredia (numeración 101–108 publicada; el orden sur → norte es una suposición). */
const CUNA: Record<string, [number, number]> = {
  '101': [46, 37.1], '102': [36.8, 27.9], '103': [27.6, 18.7], '104': [18.4, 9.5],
  '105': [-8, -17.2], '106': [-17.5, -26.7], '107': [-27, -36.2], '108': [-36.5, -46],
}
const cunas = (...ids: string[]): Block[] => ids.map((id) => ({ s0: westS(CUNA[id][0]), s1: westS(CUNA[id][1]), row0: 0, row1: 10, label: `Sector ${id}` }))

const celeste = (id: string, name: string, color: string, ids: string[], anchorZ: number, note: string): Sector => ({
  id,
  name,
  short: name.toUpperCase(),
  side: 'Oeste · Platea Celeste',
  seating: 'numbered',
  render: 'premium',
  tier: herediaTier,
  rows: 22,
  blocks: cunas(...ids),
  anchor: westS(anchorZ),
  seatWidth: 0.6,
  capacity: 150 * ids.length,
  color,
  note,
})

export const SECTORS: Sector[] = [
  {
    id: 'popular',
    name: 'Popular Pirata',
    short: 'POPULAR PIRATA',
    side: 'Norte · Luis Justo Dalbes',
    seating: 'standing',
    render: 'terrace',
    // frente a 71,4 m del centro y fondo a 84,7 m (dron 2025 + OpenStreetMap); de x = -46 a x = 38,6
    tier: { d0: 1.4, y0: 1.8, rowDepth: 0.7, rowRise: 0.42 },
    rows: 19,
    blocks: [{ s0: northS(-46), s1: northS(38.6), row0: 0, row1: 19, terrace: true }],
    stairs: [],
    seatWidth: 0.5,
    capacity: 5000,
    color: '#6cc5e8',
    note: 'Tribuna popular, de pie. Se accede con abono: el club no publica activaciones por partido para este sector.',
  },
  {
    id: 'preferencial',
    name: 'Preferencial Escuti',
    short: 'PREFERENCIAL ESCUTI',
    side: 'Sur · Pte. Alfredo Escuti',
    seating: 'general',
    render: 'terrace',
    // primera fila a 64,4 m del centro, pasillo en la fila 11 y fondo a 88 m (dron abril 2026)
    tier: { d0: 3.4, y0: 1.4, rowDepth: 0.8, rowRise: 0.38, walk: { row: 11, width: 1.2, rise: 0.5 } },
    rows: 28,
    blocks: [{ s0: southS(37.5), s1: 5.97, row0: 0, row1: 28, terrace: true }],
    // el codo SO se angosta de a poco hasta empalmar con Heredia (contorno de OpenStreetMap: 28 → 18 filas)
    taper: { s0: 5.0, s1: 5.97, rows1: 18 },
    anchor: southS(0),
    // escaleras grises de la bandeja alta (x = 26, 8,5 y -20) y una radial en el codo
    stairs: [...[26.2, 8.5, -20].map((x) => ({ s: southS(x), width: 3, row0: 11, row1: 28 })), { s: 5.25, width: 3, row0: 11, row1: 28 }],
    seatWidth: 0.5,
    capacity: 9000,
    color: '#6cc5e8',
    note: 'Gradas sin asiento fijo: ubicación libre dentro del sector.',
  },
  {
    id: 'cuellaralta',
    name: 'Cuellar Alta',
    short: 'CUELLAR ALTA',
    side: 'Este · Tomás Cuellar, bandeja superior',
    seating: 'general',
    render: 'seats',
    tier: cuellarAltaTier,
    rows: 23,
    blocks: [{ s0: 2, s1: 3, row0: 0, row1: 23, terrace: true }],
    vomits: bocas(7, 54, 1, 5, 3.2),
    seatWidth: 0.5,
    capacity: 8000,
    color: '#6cc5e8',
    note: 'Bandeja alta, con la mejor panorámica del campo. Sin asiento fijo: ubicación libre en la bandeja.',
  },
  {
    id: 'heredia',
    name: 'Platea Heredia',
    short: 'PLATEA HEREDIA',
    side: 'Oeste · Juan Carlos Heredia',
    seating: 'general',
    render: 'seats',
    tier: herediaTier,
    rows: 22,
    blocks: [
      // bandeja alta: corre hasta la Popular y dobla en la esquina (fotos del usuario desde la cancha y de dron)
      { s0: westS(57.9), s1: 7.5, row0: 10, row1: 22, terrace: true },
      // platea baja: también llega hasta la Popular
      { s0: westS(-47), s1: westS(-69), row0: 0, row1: 10, terrace: true },
      { s0: westS(57.9), s1: westS(46.3), row0: 0, row1: 10, terrace: true }, // remate sur, contra el codo
    ],
    vomits: [17, -19].map((z) => ({ s: westS(z), row: 12, rows: 5, width: 3.2 })),
    anchor: westS(2),
    seatWidth: 0.5,
    capacity: 10500,
    color: '#6cc5e8',
    note: 'Platea sin asiento fijo: ubicación libre dentro del sector.',
  },
  {
    id: 'cuellarbaja',
    name: 'Cuellar Baja',
    short: 'CUELLAR BAJA',
    side: 'Este · Tomás Cuellar, bandeja inferior',
    seating: 'general',
    render: 'seats',
    tier: cuellarBajaTier,
    rows: 15,
    // butacas azules de punta a punta, como en las fotos del usuario
    blocks: [{ s0: eastS(-57.6), s1: eastS(57.6), row0: 0, row1: 15 }],
    vomits: bocas(7, 50, 9, 4, 2.6),
    seatWidth: 0.5,
    capacity: 6000,
    color: '#2f73d9',
    note: 'Bandeja baja con butacas, cerca del campo. Sin asiento fijo: ubicación libre en la bandeja.',
  },
  {
    id: 'palcos',
    name: 'Palcos Cuellar',
    short: 'PALCOS CUELLAR',
    side: 'Este · entre Cuellar Baja y Cuellar Alta',
    seating: 'numbered',
    render: 'premium',
    tier: PALCOS_TIER,
    rows: 2,
    blocks: Array.from({ length: PALCOS_N }, (_, i) => {
      const w = (2 * PALCOS_HALF) / PALCOS_N
      const z = -PALCOS_HALF + i * w
      return { s0: eastS(z + 0.12), s1: eastS(z + w - 0.12), row0: 0, row1: 2, label: `Palco ${i + 1}` }
    }),
    anchor: eastS(1.6),
    seatWidth: 0.68,
    capacity: 240,
    color: '#1f62b4',
    note: 'Boxes privados en el entrepiso: dos filas de butacas, sala vidriada detrás y acceso propio por Hualfin. El club no publica el precio.',
  },
  celeste('celestelateral', 'Celeste Lateral', '#2f8fe6', ['101', '108'], 41.5, 'Butaca numerada en los extremos de la Platea Celeste (sectores 101 y 108). Abono anual; el 108 también tuvo activación por partido.'),
  celeste('celestecentral', 'Celeste Central', '#2380dd', ['102', '106'], 32.3, 'Butaca numerada y propia en la Platea Celeste (sectores 102 y 106). Solo abono anual.'),
  celeste('superceleste', 'Súper Celeste', '#1771d0', ['103', '104', '105', '107'], 18.5, 'Las mejores butacas del Gigante, sobre la mitad de la cancha (sectores 103, 104, 105 y 107). Solo abono anual.'),
]

export const SECTOR_BY_ID: Record<string, Sector> = Object.fromEntries(SECTORS.map((s) => [s.id, s]))

/** Precio "desde": abono más bajo, o activación más baja del partido (null = sin activación publicada). */
export function fromPrice(sector: Sector, mode: 'abono' | 'partido' | 'socio', matchId: string): number | null {
  const p = pricesOf(sector, mode, matchId)
  return p ? Math.min(...Object.values(p)) : null
}

export function pricesOf(sector: Sector, mode: 'abono' | 'partido' | 'socio', matchId: string): PriceByCategory | null {
  if (mode !== 'partido') return ABONOS[sector.id]?.prices ?? null
  return MATCHES.find((m) => m.id === matchId)?.activation[sector.id] ?? null
}

/** Valor del integrante adicional de Grupo Familiar; si no está publicado para esa categoría, 50%. */
export function familyPrice(sector: Sector, c: Category): number | null {
  const a = ABONOS[sector.id]
  if (!a?.family) return null
  return a.family[c] ?? a.prices[c] * 0.5
}

export const formatARS = (n: number) =>
  '$' + Math.round(n).toLocaleString('es-AR', { maximumFractionDigits: 0 })

