import type { PurchaseRequest, QuoteLine } from '../data/pricing'

export interface Buyer {
  name: string
  email: string
  member?: string
}

export interface OrderView {
  id: string
  status: 'pending' | 'approved' | 'in_process' | 'rejected' | 'cancelled' | 'refunded' | 'authorized' | 'paused'
  statusDetail?: string
  createdAt: string
  title: string
  event: string
  sectorId?: string
  lines: QuoteLine[]
  total: number
  installments: number
  payment: string
  recurring: boolean
  holder: string
  provider: 'mercadopago' | 'demo'
  tickets: { code: string; title: string; detail: string; amount: number; qr: string }[]
}

async function json<T>(r: Response): Promise<T> {
  const data = await r.json().catch(() => ({ error: 'El servidor de pagos no respondió.' }))
  if (!r.ok) throw new Error(data.error ?? `Error ${r.status}`)
  return data as T
}

export const payConfig = () => fetch('/api/pay/config').then((r) => json<{ provider: 'mercadopago' | 'demo'; sandbox: boolean }>(r))

/** Crea la orden en el servidor (que recalcula el precio) y devuelve la URL de pago. */
export async function startCheckout(request: PurchaseRequest, buyer: Buyer) {
  const r = await fetch('/api/pay/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ request, buyer }) })
  const res = await json<{ orderId: string; url: string }>(r)
  try {
    localStorage.setItem('cab:lastOrder', res.orderId)
  } catch {
    /* sin almacenamiento */
  }
  window.location.assign(res.url)
}

export const getOrder = (id: string) => fetch(`/api/orders/${encodeURIComponent(id)}`).then((r) => json<OrderView>(r))

export const STATUS_TEXT: Record<OrderView['status'], [string, string]> = {
  approved: ['Pago aprobado', 'Tus entradas ya están listas. Guardá esta página o imprimila: el QR es tu entrada.'],
  authorized: ['Débito automático activo', 'Tu cuota se debita todos los meses. Podés darla de baja desde Mercado Pago.'],
  pending: ['Esperando el pago', 'Si pagaste en efectivo o por transferencia, puede demorar unos minutos.'],
  in_process: ['Pago en revisión', 'Mercado Pago está revisando el pago. Esta página se actualiza sola.'],
  rejected: ['Pago rechazado', 'No se realizó ningún cobro. Probá con otro medio de pago.'],
  cancelled: ['Pago cancelado', 'La orden se canceló y las butacas se liberaron.'],
  refunded: ['Pago devuelto', 'El importe fue reintegrado.'],
  paused: ['Débito pausado', 'La suscripción está pausada en Mercado Pago.'],
}
