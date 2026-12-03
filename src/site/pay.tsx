import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { CUOTAS, CUOTA_NOTES } from '../data/club'
import { formatARS } from '../data/stadium'
import { STATUS_TEXT, getOrder, startCheckout, type OrderView } from '../lib/payments'
import { Crest } from '../ui/common'
import { Cta, Section } from './parts'

/* ================================================================== resultado del pago: #/pago/:id */
export function OrderPage({ id }: { id: string }) {
  const [o, setO] = useState<OrderView | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    let alive = true
    let t: number | undefined
    const tick = () =>
      getOrder(id)
        .then((x) => {
          if (!alive) return
          setO(x)
          // mientras esté pendiente se vuelve a consultar (el webhook puede tardar unos segundos)
          if (x.status === 'pending' || x.status === 'in_process') t = window.setTimeout(tick, 5000)
        })
        .catch((e) => alive && setErr(e.message))
    tick()
    return () => {
      alive = false
      window.clearTimeout(t)
    }
  }, [id])

  if (err) return <Shell title="Orden no encontrada" lead={err} />
  if (!o) return <Shell title="Consultando el pago…" />
  const [title, lead] = STATUS_TEXT[o.status]
  const ok = o.status === 'approved' || o.status === 'authorized'
  return (
    <Shell title={title} lead={lead} tone={ok ? 'ok' : o.status === 'rejected' || o.status === 'cancelled' ? 'bad' : 'wait'}>
      <div className="mt-6 rounded-2xl bg-white/[0.05] p-4 text-sm ring-1 ring-white/10">
        <div className="font-display text-xl font-bold">{o.title}</div>
        <div className="text-white/60">{o.event}</div>
        <div className="mt-3 space-y-1">
          {o.lines.map((l, i) => (
            <div key={i} className="flex justify-between gap-3">
              <span>
                {l.title} <span className="text-white/50">· {l.detail}</span>
              </span>
              <span className="tabular-nums">{formatARS(l.amount)}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex justify-between border-t border-white/10 pt-2 font-semibold">
          <span>
            Total · {o.payment}
            {o.installments > 1 ? ` · ${o.installments} cuotas` : ''}
          </span>
          <span className="tabular-nums">{formatARS(o.total)}</span>
        </div>
        <div className="mt-1 text-[11px] text-white/45">
          Orden {o.id}
          {o.provider === 'demo' ? ' · modo demo, sin cobro real' : ''}
        </div>
      </div>

      {o.tickets.length > 0 && (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {o.tickets.map((t) => (
            <div key={t.code} className="overflow-hidden rounded-2xl bg-white text-ink shadow-xl">
              <div className="flex items-center gap-2 bg-gradient-to-r from-[#0b1b33] to-[#14406e] px-4 py-3 text-white">
                <Crest size={28} />
                <div className="leading-tight">
                  <div className="font-display text-sm font-bold tracking-wider">CLUB ATLÉTICO BELGRANO</div>
                  <div className="text-[10px] text-white/70">Estadio Julio César Villagra</div>
                </div>
              </div>
              <div className="flex gap-3 p-4">
                <div className="min-w-0 flex-1 space-y-1.5 text-xs">
                  <div className="font-semibold">{o.event}</div>
                  <div className="font-display text-base font-bold leading-tight">{t.detail}</div>
                  <div>{t.title}</div>
                  <div className="text-ink/60">Titular: {o.holder}</div>
                </div>
                <div className="flex shrink-0 flex-col items-center">
                  <QRCodeSVG value={t.qr} size={110} fgColor="#0b1b33" level="M" />
                  <div className="mt-1 font-mono text-[9px] text-ink/60">{t.code}</div>
                </div>
              </div>
              <div className="border-t border-dashed border-ink/20 px-4 py-2 text-[10px] text-ink/55">QR firmado: se valida una sola vez en el acceso. Llevá DNI y carnet.</div>
            </div>
          ))}
        </div>
      )}
      <div className="mt-8 flex flex-wrap gap-3">
        {ok && o.tickets.length > 0 && (
          <button onClick={() => window.print()} className="rounded-full bg-white px-5 py-2.5 text-sm font-bold text-ink">
            Imprimir o guardar PDF
          </button>
        )}
        <Cta href="#/estadio">{ok ? 'Volver al estadio' : 'Intentar de nuevo'}</Cta>
        <Cta href="#/" tone="dark">
          Inicio
        </Cta>
      </div>
    </Shell>
  )
}

function Shell({ title, lead, tone = 'wait', children }: { title: string; lead?: string; tone?: 'ok' | 'bad' | 'wait'; children?: React.ReactNode }) {
  const dot = tone === 'ok' ? 'bg-emerald-400' : tone === 'bad' ? 'bg-red-400' : 'bg-amber-300 animate-pulse'
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-28">
      <div className="flex items-center gap-3">
        <span className={`h-3 w-3 rounded-full ${dot}`} />
        <h1 className="font-display text-4xl font-extrabold uppercase sm:text-5xl">{title}</h1>
      </div>
      {lead && <p className="mt-2 text-white/70">{lead}</p>}
      {children}
    </div>
  )
}

/* ================================================================== alta y pago de cuota */
export function CuotaPay() {
  const [cuota, setCuota] = useState('mayor')
  const [debito, setDebito] = useState(true)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const c = CUOTAS.find((x) => x.id === cuota)!
  const valid = name.trim().length > 1 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const submit = async () => {
    setBusy(true)
    setErr('')
    try {
      await startCheckout({ kind: 'cuota', cuotaId: cuota, debito }, { name: name.trim(), email: email.trim() })
    } catch (e) {
      setErr((e as Error).message)
      setBusy(false)
    }
  }
  const input = 'w-full rounded-lg bg-white px-3 py-2.5 text-sm text-ink outline-none ring-1 ring-ink/15 focus:ring-2 focus:ring-marca'
  return (
    <Section title="Pagá tu cuota online" tone="light" id="pagar">
      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <div className="flex flex-wrap gap-2">
            {CUOTAS.map((x) => (
              <button key={x.id} aria-pressed={x.id === cuota} onClick={() => setCuota(x.id)} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 ${x.id === cuota ? 'bg-ink text-white ring-ink' : 'ring-ink/20'}`}>
                {x.label}
              </button>
            ))}
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {([[true, 'Débito automático', 'Se cobra solo todos los meses, con 15% menos.'], [false, 'Pago del mes', 'Un pago, con cualquier medio de Mercado Pago.']] as const).map(([v, t, d]) => (
              <button key={t} aria-pressed={debito === v} onClick={() => setDebito(v)} className={`rounded-xl p-3 text-left ring-1 ${debito === v ? 'bg-marca text-white ring-marca' : 'ring-ink/20'}`}>
                <div className="font-display text-xl font-bold">{t}</div>
                <div className="text-xs opacity-80">{d}</div>
                <div className="mt-1 font-display text-2xl font-bold tabular-nums">{formatARS(v ? c.debito : c.sinDebito)}</div>
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs opacity-65">{CUOTA_NOTES[0]}</p>
        </div>
        <div className="grid content-start gap-2">
          <input className={input} placeholder="Nombre y apellido del titular" value={name} onChange={(e) => setName(e.target.value)} aria-label="Nombre y apellido" />
          <input className={input} placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" />
          <button onClick={submit} disabled={!valid || busy} className="mt-1 rounded-xl bg-[#0077b6] px-5 py-3 font-bold text-white disabled:opacity-40">
            {busy ? 'Abriendo Mercado Pago…' : debito ? 'Adherir con Mercado Pago' : 'Pagar con Mercado Pago'}
          </button>
          {err && <p role="alert" className="rounded-lg bg-red-100 px-3 py-2 text-xs text-red-800">{err}</p>}
          <p className="text-xs opacity-65">{debito ? 'Para el débito automático, usá el mismo email de tu cuenta de Mercado Pago: si no coincide, Mercado Pago rechaza la adhesión. ' : ''}Si ya sos socio/a, usá el mismo email del panel. El alta definitiva (foto y carnet) se completa en sede.</p>
        </div>
      </div>
    </Section>
  )
}
