import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

/**
 * Envío de emails transaccionales.
 * - Con RESEND_API_KEY se envía por Resend (https://resend.com), que funciona bien desde Argentina y tiene plan gratis.
 * - Sin clave, los emails se guardan en server-data/outbox/ y se ven en /api/dev/outbox (solo desarrollo).
 */
export interface MailEnv {
  RESEND_API_KEY?: string
  MAIL_FROM?: string
  NODE_ENV?: string
}

const OUTBOX = resolve(process.env.OUTBOX_DIR || 'server-data/outbox')
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export async function sendMail(env: MailEnv, to: string, subject: string, html: string) {
  if (env.RESEND_API_KEY) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM || 'Club Atlético Belgrano <no-responder@belgrano.com.ar>', to: [to], subject, html }),
      signal: AbortSignal.timeout(15000),
    })
    if (!r.ok) throw new Error(`Resend ${r.status}: ${(await r.text()).slice(0, 200)}`)
    return
  }
  mkdirSync(OUTBOX, { recursive: true })
  const file = `${Date.now()}-${to.replace(/[^a-z0-9]/gi, '_')}.html`
  writeFileSync(join(OUTBOX, file), `<!-- para: ${esc(to)} | asunto: ${esc(subject)} -->\n${html}`)
  console.log(`[mail] (sin proveedor) guardado en outbox: ${subject} → ${to}`)
}

/** Lista de la bandeja local, para probar sin proveedor. Nunca disponible en producción. */
export function outboxPage() {
  let files: string[] = []
  try {
    files = readdirSync(OUTBOX).sort().reverse().slice(0, 30)
  } catch {
    /* vacía */
  }
  const items = files
    .map((f) => {
      const raw = readFileSync(join(OUTBOX, f), 'utf8')
      const head = /<!-- para: (.*?) \| asunto: (.*?) -->/.exec(raw)
      return `<details><summary><b>${head?.[2] ?? f}</b> → ${head?.[1] ?? ''}</summary><iframe sandbox srcdoc="${raw.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></iframe></details>`
    })
    .join('')
  return `<!doctype html><meta charset="utf-8"><title>Bandeja local</title><style>body{font:14px system-ui;max-width:760px;margin:30px auto;padding:0 16px}details{border:1px solid #ddd;border-radius:8px;margin:8px 0;padding:8px}iframe{width:100%;height:520px;border:0;margin-top:8px}</style><h1>Bandeja local de emails</h1><p>Emails que se habrían enviado. Cargá RESEND_API_KEY para enviarlos de verdad.</p>${items || '<p>Vacía.</p>'}`
}

/* ---------- plantillas ---------- */
const ars = (n: number) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(n)

function layout(title: string, body: string, cta?: { href: string; label: string }) {
  return `<!doctype html><html lang="es"><body style="margin:0;background:#eef2f6;font-family:Arial,Helvetica,sans-serif;color:#10161d">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#fff;border-radius:14px;overflow:hidden">
<tr><td style="background:#0b1b33;padding:18px 24px;color:#fff;font-weight:bold;letter-spacing:1px">CLUB ATLÉTICO BELGRANO<div style="font-weight:normal;font-size:12px;color:#8fd3f5;letter-spacing:0">El Gigante de Alberdi</div></td></tr>
<tr><td style="padding:24px"><h1 style="margin:0 0 12px;font-size:22px">${esc(title)}</h1>${body}
${cta ? `<p style="margin:24px 0 8px"><a href="${esc(cta.href)}" style="background:#119fda;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:bold;display:inline-block">${esc(cta.label)}</a></p>` : ''}
</td></tr><tr><td style="padding:14px 24px;background:#f5f7fa;font-size:11px;color:#667">Arturo Orgaz 510, Barrio Alberdi, Córdoba. Si no pediste este email, ignoralo.</td></tr></table></td></tr></table></body></html>`
}

export function magicLinkMail(link: string) {
  return layout('Entrá a tu cuenta', '<p>Tocá el botón para entrar. El link vale 20 minutos y sirve una sola vez.</p>', { href: link, label: 'Entrar a Mi cuenta' })
}

export function orderMail(o: { id: string; title: string; event: string; total: number; payment: string; lines: { title: string; detail: string; amount: number }[]; recurring: boolean }, link: string) {
  const rows = o.lines.map((l) => `<tr><td style="padding:6px 0;border-bottom:1px solid #eee">${esc(l.title)}<br><span style="color:#778;font-size:12px">${esc(l.detail)}</span></td><td align="right" style="border-bottom:1px solid #eee">${ars(l.amount)}</td></tr>`).join('')
  const intro = o.recurring
    ? '<p>Tu débito automático quedó activo. Cada mes se cobra la cuota y ya estás al día para ir a la cancha.</p>'
    : '<p>Tu pago fue aprobado. Tus entradas tienen un QR firmado: se valida una sola vez en el acceso. Llevá DNI y carnet.</p>'
  return layout(
    o.recurring ? '¡Ya sos parte!' : '¡Tus entradas están listas!',
    `${intro}<p style="margin:16px 0 4px;font-weight:bold">${esc(o.title)}</p><p style="margin:0 0 8px;color:#556">${esc(o.event)}</p>
<table role="presentation" width="100%" style="font-size:14px">${rows}<tr><td style="padding-top:8px"><b>Total</b> · ${esc(o.payment)}</td><td align="right" style="padding-top:8px"><b>${ars(o.total)}</b></td></tr></table>
<p style="font-size:12px;color:#778">Orden ${esc(o.id)}</p>`,
    { href: link, label: o.recurring ? 'Ver mi cuenta' : 'Ver mis entradas' },
  )
}

export function newsletterConfirmMail(link: string) {
  return layout('Confirmá tu suscripción', '<p>Te vamos a mandar las noticias del Pirata: fixture, venta de entradas y novedades para socios. Confirmá que este email es tuyo.</p>', { href: link, label: 'Confirmar suscripción' })
}
