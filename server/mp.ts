import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'

/** Cliente mínimo de la API REST de Mercado Pago (Checkout Pro, pagos y suscripciones). */
const API = 'https://api.mercadopago.com'

export interface MpEnv {
  MP_ACCESS_TOKEN?: string
  MP_PUBLIC_KEY?: string
  MP_WEBHOOK_SECRET?: string
  /** URL pública del sitio (https). Sin ella no hay webhooks ni retorno automático. */
  PUBLIC_URL?: string
  /** "1" para abrir el checkout de pruebas (sandbox_init_point) */
  MP_SANDBOX?: string
  MP_STATEMENT?: string
}

export class MpError extends Error {
  constructor(
    message: string,
    public status = 502,
  ) {
    super(message)
  }
}

async function call<T>(env: MpEnv, method: string, path: string, body?: unknown): Promise<T> {
  const r = await fetch(API + path, {
    method,
    headers: {
      Authorization: `Bearer ${env.MP_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
      ...(method === 'POST' ? { 'X-Idempotency-Key': randomUUID() } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  })
  const text = await r.text()
  if (!r.ok) {
    let msg = text
    try {
      msg = JSON.parse(text).message ?? text
    } catch {
      /* texto plano */
    }
    throw new MpError(`Mercado Pago respondió ${r.status}: ${msg}`.slice(0, 300), r.status >= 500 ? 502 : 400)
  }
  return JSON.parse(text) as T
}

export interface PreferenceItem {
  id: string
  title: string
  description: string
  quantity: number
  unit_price: number
  currency_id: 'ARS'
  category_id: string
}

export function createPreference(
  env: MpEnv,
  p: { items: PreferenceItem[]; payer: { name: string; email: string }; reference: string; returnUrl: string; installments: number },
) {
  const https = /^https:/.test(env.PUBLIC_URL ?? '')
  const [name, ...rest] = p.payer.name.trim().split(/\s+/)
  return call<{ id: string; init_point: string; sandbox_init_point: string }>(env, 'POST', '/checkout/preferences', {
    items: p.items,
    payer: { name, surname: rest.join(' '), email: p.payer.email },
    external_reference: p.reference,
    back_urls: { success: p.returnUrl, failure: p.returnUrl, pending: p.returnUrl },
    ...(https ? { auto_return: 'approved', notification_url: `${env.PUBLIC_URL}/api/mp/webhook?source_news=webhooks` } : {}),
    statement_descriptor: env.MP_STATEMENT || 'CA BELGRANO',
    payment_methods: { installments: p.installments, default_installments: p.installments },
    binary_mode: false,
    // la reserva de butacas dura 30 minutos
    expires: true,
    expiration_date_to: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    metadata: { order_id: p.reference },
  })
}

export interface MpPayment {
  id: number
  status: string
  status_detail: string
  external_reference: string
  transaction_amount: number
  currency_id: string
}
export const getPayment = (env: MpEnv, id: string) => call<MpPayment>(env, 'GET', `/v1/payments/${encodeURIComponent(id)}`)

export interface MpPreapproval {
  id: string
  status: string
  external_reference: string
  init_point: string
  auto_recurring: { transaction_amount: number }
}
export function createPreapproval(env: MpEnv, p: { reason: string; email: string; amount: number; reference: string; returnUrl: string }) {
  return call<MpPreapproval>(env, 'POST', '/preapproval', {
    reason: p.reason,
    external_reference: p.reference,
    payer_email: p.email,
    back_url: p.returnUrl,
    status: 'pending',
    auto_recurring: { frequency: 1, frequency_type: 'months', transaction_amount: p.amount, currency_id: 'ARS' },
  })
}
export const getPreapproval = (env: MpEnv, id: string) => call<MpPreapproval>(env, 'GET', `/preapproval/${encodeURIComponent(id)}`)

/**
 * Verifica la firma x-signature de las notificaciones (HMAC-SHA256 con la clave secreta del webhook).
 * Plantilla oficial: "id:{data.id};request-id:{x-request-id};ts:{ts};"
 */
export function verifySignature(secret: string, header: string | undefined, requestId: string | undefined, dataId: string | undefined) {
  if (!header) return false
  const parts = Object.fromEntries(header.split(',').map((kv) => kv.trim().split('=') as [string, string]))
  if (!parts.ts || !parts.v1) return false
  // se descartan avisos de más de 10 minutos para evitar reenvíos maliciosos
  if (Math.abs(Date.now() - Number(parts.ts) * (parts.ts.length > 10 ? 1 : 1000)) > 10 * 60 * 1000) return false
  let manifest = ''
  if (dataId) manifest += `id:${/^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId};`
  if (requestId) manifest += `request-id:${requestId};`
  manifest += `ts:${parts.ts};`
  const want = createHmac('sha256', secret).update(manifest).digest()
  const got = Buffer.from(parts.v1, 'hex')
  return got.length === want.length && timingSafeEqual(got, want)
}

/** Traduce los estados de Mercado Pago a los de la orden. */
export function mapStatus(s: string) {
  if (s === 'approved' || s === 'authorized') return s
  if (s === 'in_process' || s === 'in_mediation' || s === 'pending') return s === 'pending' ? 'pending' : 'in_process'
  if (s === 'refunded' || s === 'charged_back') return 'refunded'
  if (s === 'cancelled') return 'cancelled'
  if (s === 'paused') return 'paused'
  return 'rejected'
}
