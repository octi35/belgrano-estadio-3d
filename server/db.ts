import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import type { Quote } from '../src/data/pricing'

/**
 * Base de datos mínima en un archivo JSON (server-data/db.json).
 * Alcanza para la demo y para un piloto; en producción reemplazar por Postgres/Supabase
 * manteniendo esta misma interfaz.
 */
export type Status = 'pending' | 'approved' | 'in_process' | 'rejected' | 'cancelled' | 'refunded' | 'authorized' | 'paused'

export interface Ticket {
  code: string
  title: string
  detail: string
  amount: number
  seat?: number
  sig: string
  usedAt?: string
}

export interface OrderRow {
  id: string
  createdAt: string
  updatedAt: string
  status: Status
  statusDetail?: string
  quote: Quote
  buyer: { name: string; email: string; member?: string }
  provider: 'mercadopago' | 'demo'
  preferenceId?: string
  preapprovalId?: string
  paymentId?: string
  tickets: Ticket[]
  /** dominio desde el que se compró, para armar links en los emails */
  origin?: string
  mailed?: boolean
}

export interface Subscriber {
  email: string
  confirmed: boolean
  at: string
}

interface Shape {
  orders: Record<string, OrderRow>
  /** webhooks recibidos (ids ya procesados, para idempotencia) */
  seen: string[]
  subscribers?: Record<string, Subscriber>
}

const FILE = resolve(process.env.DB_FILE || 'server-data/db.json')
let cache: Shape | null = null

function load(): Shape {
  if (cache) return cache
  try {
    cache = JSON.parse(readFileSync(FILE, 'utf8')) as Shape
  } catch {
    cache = { orders: {}, seen: [] }
  }
  return cache
}
function save() {
  mkdirSync(dirname(FILE), { recursive: true })
  const tmp = FILE + '.tmp'
  writeFileSync(tmp, JSON.stringify(cache, null, 1))
  renameSync(tmp, FILE)
}

export const db = {
  get: (id: string) => load().orders[id],
  all: () => Object.values(load().orders),
  byEmail: (email: string) => Object.values(load().orders).filter((o) => o.buyer.email.toLowerCase() === email.toLowerCase()),
  subscriber: (email: string) => load().subscribers?.[email.toLowerCase()],
  putSubscriber(s: Subscriber) {
    const d = load()
    d.subscribers ??= {}
    d.subscribers[s.email.toLowerCase()] = s
    save()
  },
  put(o: OrderRow) {
    o.updatedAt = new Date().toISOString()
    load().orders[o.id] = o
    save()
  },
  /** true si el evento ya se procesó (y lo marca) */
  seenOnce(key: string) {
    const s = load()
    if (s.seen.includes(key)) return true
    s.seen.push(key)
    if (s.seen.length > 5000) s.seen.splice(0, s.seen.length - 5000)
    save()
    return false
  },
}

/** Una orden pendiente retiene sus butacas 30 minutos; una aprobada, para siempre. */
const HOLD_MS = 30 * 60 * 1000
export function takenSeats(sectorId: string, eventKey: string): Set<number> {
  const now = Date.now()
  const out = new Set<number>()
  for (const o of db.all()) {
    if (o.quote.sectorId !== sectorId || o.quote.eventKey !== eventKey) continue
    const live = o.status === 'approved' || o.status === 'authorized' || ((o.status === 'pending' || o.status === 'in_process') && now - Date.parse(o.createdAt) < HOLD_MS)
    if (live) o.quote.lines.forEach((l) => l.seat !== undefined && out.add(l.seat))
  }
  return out
}
