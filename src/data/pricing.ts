import { ABONOS, ABONO_INFO, CATEGORIES, CATEGORY_LABEL, CUOTAS, PAYMENTS_ANUAL, PAYMENTS_MATCH, PAYMENTS_SEMESTRAL, type Category, type Payment } from './club'
import { SECTOR_BY_ID, familyPrice, pricesOf, type Sector } from './stadium'
import { MATCHES, seeded } from './fixture'
import { layoutSeats, type SeatInfo } from '../three/ring'

export type Mode = 'partido' | 'abono' | 'socio'

/** Lógica de precios y butacas compartida por el sitio y el servidor de pagos. */
export interface Person {
  id: number
  category: Category
  seat?: number // índice de butaca (solo sectores numerados)
}

export interface OrderTicket {
  code: string
  holder: string
  category: string
  seatLabel: string
  price: number
}

export interface Order {
  id: string
  sector: Sector
  mode: Mode
  event: string
  tickets: OrderTicket[]
  total: number
  payment: string
  buyer: string
}

export const MAX_PEOPLE = 6

/* ---------- butacas y disponibilidad (memo) ---------- */
const seatCache: Record<string, SeatInfo[]> = {}
export function seatsOf(sectorId: string): SeatInfo[] {
  if (!seatCache[sectorId]) seatCache[sectorId] = layoutSeats(SECTOR_BY_ID[sectorId])
  return seatCache[sectorId]
}

const occCache: Record<string, Uint8Array> = {}
/** 1 = ocupada. Solo tiene sentido en sectores numerados. */
export function occupancy(sectorId: string, key: string): Uint8Array {
  const k = sectorId + '|' + key
  if (!occCache[k]) {
    const seats = seatsOf(sectorId)
    const rnd = seeded(k)
    const arr = new Uint8Array(seats.length)
    // ocupación por bloques (grupos de butacas) para que se vean islas libres como en el video
    const base = key === 'abono' ? 0.74 : 0.62
    const blockState: Record<string, number> = {}
    seats.forEach((s, i) => {
      const b = `${s.block}:${Math.floor(s.row / 3)}:${Math.floor((s.num - 1) / 8)}`
      if (blockState[b] === undefined) blockState[b] = rnd() < base ? 1 : 0
      const flip = rnd() < 0.1
      arr[i] = flip ? 1 - blockState[b] : blockState[b]
    })
    occCache[k] = arr
  }
  return occCache[k]
}

export function availableCount(sector: Sector, key: string): number {
  if (key !== 'abono' && !pricesOf(sector, 'partido', key)) return 0
  if (!ABONOS[sector.id]) return 0
  if (sector.seating === 'numbered') {
    const occ = occupancy(sector.id, key)
    let n = 0
    for (let i = 0; i < occ.length; i++) if (!occ[i]) n++
    return n
  }
  const rnd = seeded(sector.id + '#' + key)
  const frac = (key === 'abono' ? 0.04 : 0.08) + rnd() * 0.28
  return Math.floor(sector.capacity * frac)
}

export const eventKey = (mode: Mode, matchId: string) => (mode === 'partido' ? matchId : 'abono')

export function seatLabel(sector: Sector, seat?: number): string {
  if (sector.seating !== 'numbered' || seat === undefined) {
    return sector.seating === 'standing' ? 'Popular · de pie' : 'Ubicación libre'
  }
  const s = seatsOf(sector.id)[seat]
  return `${sector.blocks[s.block].label ?? sector.name} · Fila ${s.row} · Butaca ${s.num}`
}

/* ---------- precios ---------- */
export interface PriceLine {
  label: string
  detail: string
  amount: number
}

export function priceLines(sector: Sector, mode: Mode, matchId: string, people: Person[], family: boolean): PriceLine[] {
  const prices = pricesOf(sector, mode, matchId)
  return people.map((p, i) => {
    const detail = seatLabel(sector, p.seat)
    const base = prices?.[p.category] ?? 0
    if (mode === 'partido') return { label: `Activación · ${CATEGORY_LABEL[p.category]}`, detail, amount: base }
    if (ABONOS[sector.id]?.kind === 'anual') return { label: 'Abono anual 2026 · precio socio/a', detail, amount: base }
    const extra = familyPrice(sector, p.category)
    if (family && extra !== null) {
      if (i === 0) return { label: 'Titular · Grupo Familiar', detail, amount: ABONOS[sector.id].prices.mayor }
      return { label: `${CATEGORY_LABEL[p.category]} · adicional Grupo Familiar`, detail, amount: extra }
    }
    return { label: CATEGORY_LABEL[p.category], detail, amount: base }
  })
}

/** Formas de pago publicadas para lo que se está comprando. */
export function paymentsFor(sector: Sector, mode: Mode): Payment[] {
  if (mode === 'partido') return PAYMENTS_MATCH
  return ABONOS[sector.id]?.kind === 'anual' ? PAYMENTS_ANUAL : PAYMENTS_SEMESTRAL
}
export function paymentOf(sector: Sector, mode: Mode, id: string): Payment {
  const list = paymentsFor(sector, mode)
  return list.find((p) => p.id === id) ?? list[0]
}
export function productName(sector: Sector, mode: Mode) {
  if (mode === 'partido') return 'Activación por partido'
  return ABONOS[sector.id]?.kind === 'anual' ? 'Abono anual Platea Celeste 2026' : ABONO_INFO.season
}


/* ---------- cobro online (lo usan el checkout y el servidor de pagos) ---------- */
/** Una forma de pago se puede cobrar por Mercado Pago solo si el club la publica para la web. */
export const isOnline = (p: Payment) => /web/.test(p.where)
export const onlinePayments = (sector: Sector, mode: Mode) => paymentsFor(sector, mode).filter(isOnline)

export interface TicketRequest {
  kind: 'entrada'
  mode: Mode
  matchId: string
  sectorId: string
  people: { category: Category; seat?: number }[]
  family: boolean
  payment: string
}
export interface CuotaRequest {
  kind: 'cuota'
  cuotaId: string
  /** true = débito automático mensual (suscripción); false = pago del mes */
  debito: boolean
}
export type PurchaseRequest = TicketRequest | CuotaRequest

export interface QuoteLine {
  title: string
  detail: string
  amount: number
  seat?: number
}
export interface Quote {
  title: string
  event: string
  sectorId?: string
  /** clave de evento para bloquear butacas (partido o abono) */
  eventKey?: string
  lines: QuoteLine[]
  total: number
  installments: number
  paymentLabel: string
  recurring: boolean
}

export class QuoteError extends Error {}
const fail = (m: string): never => {
  throw new QuoteError(m)
}

/**
 * Recalcula todo desde los datos oficiales. El servidor nunca confía en los montos del navegador:
 * solo en qué se quiere comprar.
 */
export function quote(req: PurchaseRequest): Quote {
  if (req.kind === 'cuota') {
    const c = CUOTAS.find((x) => x.id === req.cuotaId) ?? fail('Categoría de cuota inexistente')
    const amount = req.debito ? c.debito : c.sinDebito
    return {
      title: `Cuota social · ${c.label}`,
      event: req.debito ? 'Débito automático mensual' : 'Pago de la cuota del mes',
      lines: [{ title: `Cuota ${c.label}`, detail: `${c.detail}${req.debito ? ' · con 15% por débito' : ''}`, amount }],
      total: amount,
      installments: 1,
      paymentLabel: req.debito ? 'Mercado Pago · débito automático' : 'Mercado Pago',
      recurring: req.debito,
    }
  }
  const sector = SECTOR_BY_ID[req.sectorId] ?? fail('Sector inexistente')
  if (req.mode === 'socio') fail('Modo inválido')
  if (!Array.isArray(req.people) || req.people.length < 1 || req.people.length > MAX_PEOPLE) fail('Cantidad de personas inválida')
  if (req.mode === 'partido' && !MATCHES.some((m) => m.id === req.matchId)) fail('Partido inexistente')
  const key = eventKey(req.mode, req.matchId)
  if (req.mode === 'partido' ? !pricesOf(sector, 'partido', req.matchId) : !ABONOS[sector.id]) fail('Ese sector no está a la venta para este evento')
  const people: Person[] = req.people.map((p, i) => {
    if (!CATEGORIES.includes(p.category)) fail('Categoría inválida')
    return { id: i + 1, category: p.category, seat: p.seat }
  })
  if (sector.seating === 'numbered') {
    const total = seatsOf(sector.id).length
    const occ = occupancy(sector.id, key)
    const seen = new Set<number>()
    for (const p of people) {
      if (p.seat === undefined || !Number.isInteger(p.seat) || p.seat < 0 || p.seat >= total) fail('Elegí una butaca para cada persona')
      if (occ[p.seat!] || seen.has(p.seat!)) fail('Una de las butacas ya no está disponible')
      seen.add(p.seat!)
    }
  } else people.forEach((p) => (p.seat = undefined))
  const family = !!req.family && req.mode === 'abono' && people.length > 1
  const pay = paymentsFor(sector, req.mode).find((p) => p.id === req.payment) ?? fail('Forma de pago inexistente')
  if (!isOnline(pay)) fail(`“${pay.label}” se abona ${pay.where}`)
  const lines = priceLines(sector, req.mode, req.matchId, people, family)
  if (lines.some((l) => !(l.amount > 0))) fail('Sin precio publicado para esa categoría')
  const match = MATCHES.find((m) => m.id === req.matchId)!
  const k = 1 + pay.surcharge
  const ls = lines.map((l, i) => ({ title: l.label, detail: l.detail, amount: Math.round(l.amount * k), seat: people[i].seat }))
  return {
    title: `${productName(sector, req.mode)} · ${sector.name}`,
    event: req.mode === 'partido' ? `Belgrano vs ${match.rival} · ${match.date} ${match.time}` : productName(sector, req.mode),
    sectorId: sector.id,
    eventKey: key,
    lines: ls,
    total: ls.reduce((a, l) => a + l.amount, 0),
    installments: pay.installments,
    paymentLabel: `Mercado Pago · ${pay.id === '1p' ? '1 pago' : pay.label}`,
    recurring: false,
  }
}
