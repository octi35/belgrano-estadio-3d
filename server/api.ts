import type { IncomingMessage, ServerResponse } from 'node:http'
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { QuoteError, quote, type PurchaseRequest } from '../src/data/pricing'
import { db, takenSeats, type OrderRow, type Status } from './db'
import { MpError, createPreapproval, createPreference, getPayment, getPreapproval, mapStatus, verifySignature, type MpEnv } from './mp'
import { demoPage } from './demo'
import { magicLinkMail, newsletterConfirmMail, orderMail, outboxPage, sendMail, type MailEnv } from './mail'

/**
 * API de pagos del sitio. Se monta igual en `npm run dev` (plugin de Vite) y en producción (server/prod.ts).
 * Sin MP_ACCESS_TOKEN funciona en modo demo: un simulador reemplaza al checkout y no se cobra nada.
 */
export interface Env extends MpEnv, MailEnv {
  TICKET_SECRET?: string
  STAFF_KEY?: string
  SESSION_SECRET?: string
}

type Req = IncomingMessage & { body?: unknown }
const live = (env: Env) => !!env.MP_ACCESS_TOKEN

function send(res: ServerResponse, code: number, data: unknown, headers: Record<string, string> = {}) {
  const body = typeof data === 'string' ? data : JSON.stringify(data)
  res.writeHead(code, {
    'Content-Type': typeof data === 'string' ? 'text/html; charset=utf-8' : 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  })
  res.end(body)
}

async function readBody(req: Req): Promise<{ raw: string; json: any }> {
  let raw = ''
  for await (const chunk of req) {
    raw += chunk
    if (raw.length > 32_000) throw new MpError('Pedido demasiado grande', 413)
  }
  let json: any = {}
  try {
    json = raw ? JSON.parse(raw) : {}
  } catch {
    if (!/^[\w%=&.-]*$/.test(raw)) throw new MpError('JSON inválido', 400)
  }
  return { raw, json }
}

/* ---------- límites por IP para el alta de órdenes ---------- */
const hits = new Map<string, number[]>()
function limited(req: Req, max = 12, windowMs = 60_000) {
  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0].trim() || req.socket.remoteAddress || '?'
  const now = Date.now()
  const list = (hits.get(ip) ?? []).filter((t) => now - t < windowMs)
  list.push(now)
  hits.set(ip, list)
  return list.length > max
}

/* ---------- entradas firmadas ---------- */
const secret = (env: Env) => env.TICKET_SECRET || 'solo-desarrollo-cambiar'
const sign = (env: Env, code: string) => createHmac('sha256', secret(env)).update(code).digest('hex').slice(0, 20)
export const qrValue = (code: string, sig: string) => `CAB1:${code}:${sig}`

function issueTickets(env: Env, o: OrderRow) {
  if (o.tickets.length || o.quote.recurring) return
  o.tickets = o.quote.lines.map((l, i) => {
    const code = `${o.id}-${i + 1}`
    return { code, title: l.title, detail: l.detail, amount: l.amount, seat: l.seat, sig: sign(env, code) }
  })
}

function setStatus(env: Env, o: OrderRow, s: Status, detail?: string, paymentId?: string) {
  // un pago aprobado no vuelve a pendiente por un aviso que llega tarde
  if ((o.status === 'approved' || o.status === 'authorized') && (s === 'pending' || s === 'in_process')) return
  o.status = s
  if (detail) o.statusDetail = detail
  if (paymentId) o.paymentId = paymentId
  if (s === 'approved') issueTickets(env, o)
  const notify = (s === 'approved' || s === 'authorized') && !o.mailed
  if (notify) o.mailed = true
  db.put(o)
  if (notify) {
    const base = env.PUBLIC_URL?.replace(/\/$/, '') || o.origin || ''
    const link = o.quote.recurring ? `${base}/#/mi-cuenta` : `${base}/#/pago/${o.id}`
    const subject = o.quote.recurring ? 'Tu débito automático está activo' : `Tus entradas · ${o.quote.event}`
    sendMail(env, o.buyer.email, subject, orderMail({ ...o.quote, id: o.id, payment: o.quote.paymentLabel }, link)).catch((e) => console.error('[mail] no se pudo enviar', e))
  }
}

/* ---------- sesión por email (link mágico, sin contraseña) ---------- */
const sessKey = (env: Env) => env.SESSION_SECRET || secret(env)
function token(env: Env, kind: 'link' | 'sess' | 'news', email: string, ttlMs: number) {
  const body = Buffer.from(JSON.stringify({ k: kind, e: email.toLowerCase(), x: Date.now() + ttlMs })).toString('base64url')
  return `${body}.${createHmac('sha256', sessKey(env)).update(body).digest('base64url')}`
}
function readToken(env: Env, kind: string, t: string | undefined): string | null {
  if (!t) return null
  const [body, sig] = t.split('.')
  if (!body || !sig) return null
  const want = Buffer.from(createHmac('sha256', sessKey(env)).update(body).digest('base64url'))
  const got = Buffer.from(sig)
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString())
    return p.k === kind && p.x > Date.now() ? String(p.e) : null
  } catch {
    return null
  }
}
const cookie = (req: Req, name: string) =>
  (req.headers.cookie ?? '')
    .split(';')
    .map((c) => c.trim().split('='))
    .find(([k]) => k === name)?.[1]
const sessionEmail = (env: Env, req: Req) => readToken(env, 'sess', cookie(req, 'cab_s'))
const validEmail = (e: string) => /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 120

/** Lo que ve el comprador: nunca el email ni los ids internos de Mercado Pago. */
function publicView(o: OrderRow) {
  const paid = o.status === 'approved'
  return {
    id: o.id,
    status: o.status,
    statusDetail: o.statusDetail,
    createdAt: o.createdAt,
    title: o.quote.title,
    event: o.quote.event,
    sectorId: o.quote.sectorId,
    lines: o.quote.lines,
    total: o.quote.total,
    installments: o.quote.installments,
    payment: o.quote.paymentLabel,
    recurring: o.quote.recurring,
    holder: o.buyer.name,
    provider: o.provider,
    tickets: paid ? o.tickets.map((t) => ({ code: t.code, title: t.title, detail: t.detail, amount: t.amount, qr: qrValue(t.code, t.sig) })) : [],
  }
}

function origin(env: Env, req: Req) {
  if (env.PUBLIC_URL) return env.PUBLIC_URL.replace(/\/$/, '')
  const host = req.headers.host ?? 'localhost:5173'
  return `${(req.headers['x-forwarded-proto'] as string) || 'http'}://${host}`
}

const newId = () => 'BEL-' + randomBytes(6).toString('base64url').toUpperCase().replace(/[^A-Z0-9]/g, 'X')

/* ---------- alta de orden ---------- */
async function checkout(env: Env, req: Req, res: ServerResponse) {
  if (limited(req)) return send(res, 429, { error: 'Demasiados intentos, esperá un minuto.' })
  const { json } = await readBody(req)
  const request = json.request as PurchaseRequest
  const buyer = json.buyer ?? {}
  const name = String(buyer.name ?? '').trim().slice(0, 80)
  const email = String(buyer.email ?? '').trim().slice(0, 120)
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(res, 400, { error: 'Completá nombre y un email válido.' })
  if (!request || (request.kind !== 'entrada' && request.kind !== 'cuota')) return send(res, 400, { error: 'Pedido inválido' })

  const q = quote(request)
  if (q.sectorId && q.eventKey) {
    const taken = takenSeats(q.sectorId, q.eventKey)
    if (q.lines.some((l) => l.seat !== undefined && taken.has(l.seat))) return send(res, 409, { error: 'Alguien acaba de reservar una de esas butacas. Elegí otra.' })
  }
  const now = new Date().toISOString()
  const o: OrderRow = {
    id: newId(),
    createdAt: now,
    updatedAt: now,
    status: 'pending',
    quote: q,
    buyer: { name, email, member: String(buyer.member ?? '').replace(/\D/g, '').slice(0, 10) || undefined },
    provider: live(env) ? 'mercadopago' : 'demo',
    tickets: [],
  }
  o.origin = origin(env, req)
  const back = `${o.origin}/api/pay/return?o=${o.id}`

  if (!live(env)) {
    db.put(o)
    return send(res, 200, { orderId: o.id, url: `/api/demo/pay?o=${o.id}`, provider: 'demo' })
  }
  if (q.recurring) {
    const pre = await createPreapproval(env, { reason: `Club Atlético Belgrano · ${q.title}`, email, amount: q.total, reference: o.id, returnUrl: back })
    o.preapprovalId = pre.id
    db.put(o)
    return send(res, 200, { orderId: o.id, url: pre.init_point, provider: 'mercadopago' })
  }
  const pref = await createPreference(env, {
    items: q.lines.map((l, i) => ({
      id: `${o.id}-${i + 1}`,
      title: `${l.title}`.slice(0, 250),
      description: `${q.event} · ${l.detail}`.slice(0, 250),
      quantity: 1,
      unit_price: l.amount,
      currency_id: 'ARS',
      category_id: 'tickets',
    })),
    payer: { name, email },
    reference: o.id,
    returnUrl: back,
    installments: q.installments,
  })
  o.preferenceId = pref.id
  db.put(o)
  return send(res, 200, { orderId: o.id, url: env.MP_SANDBOX === '1' ? pref.sandbox_init_point : pref.init_point, provider: 'mercadopago' })
}

/** Consulta a Mercado Pago el estado real; nunca se confía en los parámetros de la URL de retorno. */
async function syncPayment(env: Env, paymentId: string) {
  const p = await getPayment(env, paymentId)
  const o = db.get(p.external_reference)
  if (!o) return
  if (p.status === 'approved' && (p.currency_id !== 'ARS' || Math.abs(p.transaction_amount - o.quote.total) > 1)) {
    return setStatus(env, o, 'rejected', 'Monto no coincide con la orden', String(p.id))
  }
  setStatus(env, o, mapStatus(p.status) as Status, p.status_detail, String(p.id))
}
async function syncPreapproval(env: Env, id: string) {
  const p = await getPreapproval(env, id)
  const o = db.get(p.external_reference)
  if (o) setStatus(env, o, mapStatus(p.status) as Status, p.status)
}

async function returnFromCheckout(env: Env, req: Req, res: ServerResponse, url: URL) {
  const id = url.searchParams.get('o') ?? ''
  const o = db.get(id)
  if (o && live(env)) {
    const pid = url.searchParams.get('payment_id') || url.searchParams.get('collection_id')
    const pre = url.searchParams.get('preapproval_id')
    try {
      if (pid && pid !== 'null') await syncPayment(env, pid)
      else if (pre) await syncPreapproval(env, pre)
    } catch (e) {
      console.error('[pagos] no se pudo verificar el retorno', e)
    }
  }
  send(res, 302, '', { Location: `${origin(env, req)}/#/pago/${encodeURIComponent(id)}` })
}

async function webhook(env: Env, req: Req, res: ServerResponse, url: URL) {
  const { json } = await readBody(req)
  const type = String(json.type ?? url.searchParams.get('type') ?? url.searchParams.get('topic') ?? '')
  const dataId = String(url.searchParams.get('data.id') ?? json.data?.id ?? url.searchParams.get('id') ?? '')
  if (env.MP_WEBHOOK_SECRET && !verifySignature(env.MP_WEBHOOK_SECRET, req.headers['x-signature'] as string, req.headers['x-request-id'] as string, url.searchParams.get('data.id') ?? undefined)) {
    return send(res, 401, { error: 'firma inválida' })
  }
  // se responde rápido; Mercado Pago reintenta si no recibe 200/201
  send(res, 200, { ok: true })
  if (!live(env) || !dataId || db.seenOnce(`${type}:${dataId}:${json.action ?? ''}`)) return
  try {
    if (type === 'payment') await syncPayment(env, dataId)
    else if (type === 'subscription_preapproval' || type === 'preapproval') await syncPreapproval(env, dataId)
    // cobro mensual de una suscripción ya activa
    else if (type === 'subscription_authorized_payment') console.log('[pagos] cobro mensual de suscripción', dataId)
  } catch (e) {
    console.error('[pagos] error procesando aviso', type, dataId, e)
  }
}

/* ---------- control de acceso ---------- */
function findTicket(env: Env, q: string) {
  const m = /^CAB1:([A-Z0-9X-]+-\d+):([0-9a-f]{20})$/.exec(q.trim())
  if (!m) return null
  const want = Buffer.from(sign(env, m[1]))
  const got = Buffer.from(m[2])
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null
  const o = db.get(m[1].replace(/-\d+$/, ''))
  const t = o?.tickets.find((x) => x.code === m[1])
  return o && t ? { o, t } : null
}

export async function handle(env: Env, req: Req, res: ServerResponse) {
  const url = new URL(req.url ?? '/', 'http://x')
  const path = url.pathname
  try {
    if (path === '/api/health') return send(res, 200, { ok: true })
    if (path === '/api/pay/config') return send(res, 200, { provider: live(env) ? 'mercadopago' : 'demo', sandbox: env.MP_SANDBOX === '1' })
    if (path === '/api/pay/checkout' && req.method === 'POST') return await checkout(env, req, res)
    if (path === '/api/pay/return') return await returnFromCheckout(env, req, res, url)
    if (path === '/api/mp/webhook' && req.method === 'POST') return await webhook(env, req, res, url)

    const om = /^\/api\/orders\/([A-Z0-9X-]{6,20})$/.exec(path)
    if (om && req.method === 'GET') {
      const o = db.get(om[1])
      return o ? send(res, 200, publicView(o)) : send(res, 404, { error: 'Orden inexistente' })
    }

    if (path === '/api/demo/pay') {
      if (live(env)) return send(res, 404, { error: 'No disponible' })
      const o = db.get(url.searchParams.get('o') ?? '')
      if (!o) return send(res, 404, 'Orden inexistente')
      if (req.method === 'POST') {
        const r = url.searchParams.get('r')
        const s: Status = r === 'approved' ? (o.quote.recurring ? 'authorized' : 'approved') : r === 'pending' ? 'in_process' : 'rejected'
        setStatus(env, o, s, r === 'rejected' ? 'cc_rejected_other_reason' : undefined, 'DEMO-' + Date.now())
        return send(res, 302, '', { Location: `/#/pago/${o.id}` })
      }
      return send(res, 200, demoPage(o))
    }

    /* ---------- cuenta ---------- */
    if (path === '/api/auth/link' && req.method === 'POST') {
      if (limited(req, 5)) return send(res, 429, { error: 'Demasiados intentos, esperá un minuto.' })
      const { json } = await readBody(req)
      const email = String(json.email ?? '').trim().toLowerCase()
      if (!validEmail(email)) return send(res, 400, { error: 'Ingresá un email válido.' })
      const link = `${origin(env, req)}/api/auth/verify?t=${token(env, 'link', email, 20 * 60 * 1000)}`
      await sendMail(env, email, 'Entrá a tu cuenta del Club Atlético Belgrano', magicLinkMail(link))
      // misma respuesta exista o no el email, para no revelar quién compró
      return send(res, 200, { ok: true, dev: !env.RESEND_API_KEY && env.NODE_ENV !== 'production' })
    }
    if (path === '/api/auth/verify') {
      const t = url.searchParams.get('t') ?? ''
      const email = readToken(env, 'link', t)
      if (!email || db.seenOnce('link:' + t.slice(-24))) return send(res, 302, '', { Location: '/#/mi-cuenta/vencido' })
      const secure = /^https:/.test(origin(env, req)) ? '; Secure' : ''
      return send(res, 302, '', { Location: '/#/mi-cuenta', 'Set-Cookie': `cab_s=${token(env, 'sess', email, 30 * 86400_000)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${30 * 86400}${secure}` })
    }
    if (path === '/api/auth/logout' && req.method === 'POST') return send(res, 200, { ok: true }, { 'Set-Cookie': 'cab_s=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' })
    if (path === '/api/me') {
      const email = sessionEmail(env, req)
      // sin sesión no es un error: la página muestra el ingreso (evita un 401 en la consola)
      if (!email) return send(res, 200, null)
      const orders = db
        .byEmail(email)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(publicView)
      return send(res, 200, { email, orders, newsletter: !!db.subscriber(email)?.confirmed, debito: orders.some((o) => o.recurring && o.status === 'authorized') })
    }

    /* ---------- newsletter con doble confirmación ---------- */
    if (path === '/api/newsletter' && req.method === 'POST') {
      if (limited(req, 5)) return send(res, 429, { error: 'Demasiados intentos, esperá un minuto.' })
      const { json } = await readBody(req)
      const email = String(json.email ?? '').trim().toLowerCase()
      if (!validEmail(email)) return send(res, 400, { error: 'Ingresá un email válido.' })
      if (!db.subscriber(email)?.confirmed) {
        db.putSubscriber({ email, confirmed: false, at: new Date().toISOString() })
        const link = `${origin(env, req)}/api/newsletter/confirm?t=${token(env, 'news', email, 7 * 86400_000)}`
        await sendMail(env, email, 'Confirmá tu suscripción a las noticias del Pirata', newsletterConfirmMail(link))
      }
      return send(res, 200, { ok: true })
    }
    if (path === '/api/newsletter/confirm') {
      const email = readToken(env, 'news', url.searchParams.get('t') ?? '')
      if (email) db.putSubscriber({ email, confirmed: true, at: new Date().toISOString() })
      return send(res, 302, '', { Location: `/#/suscripcion/${email ? 'ok' : 'vencida'}` })
    }
    if (path === '/api/dev/outbox' && env.NODE_ENV !== 'production' && !env.RESEND_API_KEY) return send(res, 200, outboxPage())

    if (path === '/api/tickets/verify') {
      const f = findTicket(env, url.searchParams.get('q') ?? '')
      if (!f) return send(res, 200, { valid: false, reason: 'QR inválido o adulterado' })
      if (f.o.status !== 'approved') return send(res, 200, { valid: false, reason: 'La orden no está pagada' })
      return send(res, 200, { valid: !f.t.usedAt, reason: f.t.usedAt ? `Ya ingresó (${f.t.usedAt})` : 'Habilitada', event: f.o.quote.event, title: f.t.title, detail: f.t.detail, holder: f.o.buyer.name })
    }
    if (path === '/api/tickets/checkin' && req.method === 'POST') {
      const key = String(req.headers['x-staff-key'] ?? '')
      if (!env.STAFF_KEY || key.length !== env.STAFF_KEY.length || !timingSafeEqual(Buffer.from(key), Buffer.from(env.STAFF_KEY))) return send(res, 401, { error: 'Clave de personal inválida' })
      const { json } = await readBody(req)
      const f = findTicket(env, String(json.q ?? ''))
      if (!f || f.o.status !== 'approved') return send(res, 200, { ok: false, reason: 'Entrada inválida' })
      if (f.t.usedAt) return send(res, 200, { ok: false, reason: `Ya ingresó (${f.t.usedAt})` })
      f.t.usedAt = new Date().toISOString()
      db.put(f.o)
      return send(res, 200, { ok: true, reason: 'Ingreso registrado' })
    }
    return send(res, 404, { error: 'No encontrado' })
  } catch (e) {
    if (e instanceof QuoteError) return send(res, 400, { error: e.message })
    if (e instanceof MpError) return send(res, e.status, { error: e.message })
    console.error('[api]', e)
    return send(res, 500, { error: 'Error interno' })
  }
}
