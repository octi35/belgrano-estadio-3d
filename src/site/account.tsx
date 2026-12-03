import { useEffect, useState } from 'react'
import { formatARS } from '../data/stadium'
import { STATUS_TEXT, type OrderView } from '../lib/payments'
import { Cta } from './parts'

interface Me {
  email: string
  orders: OrderView[]
  newsletter: boolean
  debito: boolean
}

async function post(url: string, body?: unknown) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error ?? 'No se pudo completar. Probá de nuevo.')
  return j
}

/* ================================================================== #/mi-cuenta */
export function MyAccount({ tab }: { tab: string }) {
  const [me, setMe] = useState<Me | null | undefined>(undefined)
  useEffect(() => {
    fetch('/api/me')
      .then((r) => (r.ok ? r.json() : null))
      .then(setMe)
      .catch(() => setMe(null))
  }, [])
  if (me === undefined) return <Wrap title="Mi cuenta" lead="Cargando…" />
  if (!me) return <Login expired={tab === 'vencido'} />

  const tickets = me.orders.filter((o) => !o.recurring)
  const subs = me.orders.filter((o) => o.recurring)
  return (
    <Wrap title="Mi cuenta" lead={me.email}>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <Stat label="Cuota" value={me.debito ? 'Débito activo' : 'Sin débito'} tone={me.debito ? 'ok' : 'warn'} />
        <Stat label="Compras" value={String(tickets.filter((o) => o.status === 'approved').length)} />
        <Stat label="Noticias por email" value={me.newsletter ? 'Suscripto' : 'No'} />
      </div>
      {!me.debito && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-marca/15 p-4 ring-1 ring-marca/40">
          <p className="text-sm text-white/85">Con débito automático pagás 15% menos y nunca te quedás sin poder entrar a la cancha.</p>
          <Cta href="#/socios">Adherir mi cuota</Cta>
        </div>
      )}

      <h2 className="mt-10 font-display text-3xl font-bold uppercase">Mis entradas y abonos</h2>
      {tickets.length === 0 ? (
        <p className="mt-2 text-white/65">
          Todavía no compraste con este email. <a href="#/estadio" className="text-celeste underline">Elegí tu lugar en el estadio</a>.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-white/10 rounded-2xl bg-white/[0.04] ring-1 ring-white/10">
          {tickets.map((o) => (
            <OrderRow key={o.id} o={o} />
          ))}
        </ul>
      )}
      {subs.length > 0 && (
        <>
          <h2 className="mt-10 font-display text-3xl font-bold uppercase">Cuota social</h2>
          <ul className="mt-3 divide-y divide-white/10 rounded-2xl bg-white/[0.04] ring-1 ring-white/10">
            {subs.map((o) => (
              <OrderRow key={o.id} o={o} />
            ))}
          </ul>
        </>
      )}
      <button
        className="mt-10 text-sm text-white/55 underline hover:text-white"
        onClick={() => post('/api/auth/logout').finally(() => setMe(null))}
      >
        Cerrar sesión
      </button>
    </Wrap>
  )
}

function OrderRow({ o }: { o: OrderView }) {
  const ok = o.status === 'approved' || o.status === 'authorized'
  return (
    <li>
      <a href={`#/pago/${o.id}`} className="flex items-center gap-4 p-4 transition hover:bg-white/[0.04]">
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${ok ? 'bg-emerald-400' : o.status === 'rejected' || o.status === 'cancelled' ? 'bg-red-400' : 'bg-amber-300'}`} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{o.title}</span>
          <span className="block truncate text-xs text-white/55">
            {o.event} · {STATUS_TEXT[o.status][0]}
          </span>
        </span>
        <span className="font-display text-lg font-bold tabular-nums">{formatARS(o.total)}</span>
        <span aria-hidden className="text-white/40">→</span>
      </a>
    </li>
  )
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'ok' | 'warn' }) {
  return (
    <div className="rounded-2xl bg-white/[0.05] p-4 ring-1 ring-white/10">
      <div className="text-xs uppercase tracking-wider text-white/50">{label}</div>
      <div className={`mt-1 font-display text-2xl font-bold ${tone === 'ok' ? 'text-emerald-300' : tone === 'warn' ? 'text-amber-200' : ''}`}>{value}</div>
    </div>
  )
}

function Login({ expired }: { expired: boolean }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle')
  const [dev, setDev] = useState(false)
  const [err, setErr] = useState('')
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setState('busy')
    setErr('')
    try {
      const r = await post('/api/auth/link', { email })
      setDev(!!r.dev)
      setState('sent')
    } catch (x) {
      setErr((x as Error).message)
      setState('idle')
    }
  }
  return (
    <Wrap title="Mi cuenta" lead="Tus entradas, abonos y cuota en un solo lugar. Sin contraseña: te mandamos un link al email.">
      {expired && <p className="mt-4 rounded-lg bg-amber-300/15 px-3 py-2 text-sm text-amber-100">El link venció o ya se usó. Pedí uno nuevo.</p>}
      {state === 'sent' ? (
        <div className="mt-6 rounded-2xl bg-white/[0.05] p-5 ring-1 ring-white/10">
          <div className="font-display text-2xl font-bold">Revisá tu email</div>
          <p className="mt-1 text-sm text-white/70">
            Si <b>{email}</b> es correcto, en un minuto te llega el link para entrar. Vale 20 minutos.
          </p>
          {dev && (
            <p className="mt-3 text-xs text-white/50">
              Modo desarrollo: el email quedó en la{' '}
              <a href="/api/dev/outbox" target="_blank" rel="noreferrer" className="underline">
                bandeja local
              </a>
              .
            </p>
          )}
        </div>
      ) : (
        <form onSubmit={submit} className="mt-6 flex max-w-lg flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="acc-email">
            Email
          </label>
          <input
            id="acc-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tu@email.com"
            className="flex-1 rounded-lg bg-white px-4 py-3 text-ink outline-none ring-2 ring-transparent focus:ring-celeste"
          />
          <button disabled={state === 'busy'} className="rounded-lg bg-marca px-5 py-3 font-semibold text-white disabled:opacity-50">
            {state === 'busy' ? 'Enviando…' : 'Enviarme el link'}
          </button>
        </form>
      )}
      {err && <p role="alert" className="mt-2 text-sm text-red-300">{err}</p>}
      <p className="mt-6 max-w-lg text-xs text-white/50">Usá el mismo email con el que compraste o pagás la cuota. El carnet y los datos del padrón se siguen gestionando en sede.</p>
    </Wrap>
  )
}

function Wrap({ title, lead, children }: { title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-28">
      <h1 className="font-display text-5xl font-extrabold uppercase">{title}</h1>
      {lead && <p className="mt-2 text-white/70">{lead}</p>}
      {children}
    </div>
  )
}

/* ================================================================== newsletter (pie) */
export function Newsletter() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle')
  const [err, setErr] = useState('')
  if (state === 'sent') return <p className="text-sm text-celeste-2">Listo: te mandamos un email para confirmar la suscripción.</p>
  return (
    <form
      className="flex gap-2"
      onSubmit={async (e) => {
        e.preventDefault()
        setState('busy')
        setErr('')
        try {
          await post('/api/newsletter', { email })
          setState('sent')
        } catch (x) {
          setErr((x as Error).message)
          setState('idle')
        }
      }}
    >
      <label htmlFor="nl" className="sr-only">
        Email para recibir noticias
      </label>
      <input id="nl" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@email.com" className="min-w-0 flex-1 rounded-md bg-white/10 px-3 py-2 text-sm outline-none ring-1 ring-white/15 placeholder:text-white/40 focus:ring-celeste" />
      <button disabled={state === 'busy'} className="rounded-md bg-marca px-3 py-2 text-sm font-semibold disabled:opacity-50">
        Suscribirme
      </button>
      {err && <span role="alert" className="sr-only">{err}</span>}
    </form>
  )
}

export function SubscriptionResult({ ok }: { ok: boolean }) {
  return (
    <Wrap title={ok ? '¡Suscripción confirmada!' : 'El link venció'} lead={ok ? 'Vas a recibir el fixture, la venta de entradas y las novedades para socios.' : 'Volvé a suscribirte desde el pie de la página.'}>
      <div className="mt-6">
        <Cta href="#/">Ir al inicio</Cta>
      </div>
    </Wrap>
  )
}

/* ================================================================== fixture → calendario (.ics) */
export function fixtureIcs(rows: { date: string; time: string; rival: string; where: string; league: string }[]) {
  const pad = (n: number) => String(n).padStart(2, '0')
  const ev = rows
    .map((r) => {
      const d = /(\d{2})\/(\d{2})\/(\d{4})/.exec(r.date)
      const t = /(\d{1,2}):(\d{2})/.exec(r.time)
      if (!d) return ''
      // Córdoba es UTC-3 todo el año
      const start = new Date(Date.UTC(+d[3], +d[2] - 1, +d[1], (t ? +t[1] : 12) + 3, t ? +t[2] : 0))
      const end = new Date(start.getTime() + 2 * 3600_000)
      const f = (x: Date) => `${x.getUTCFullYear()}${pad(x.getUTCMonth() + 1)}${pad(x.getUTCDate())}T${pad(x.getUTCHours())}${pad(x.getUTCMinutes())}00Z`
      const title = r.where === 'Local' ? `Belgrano vs ${r.rival}` : `${r.rival} vs Belgrano`
      return [
        'BEGIN:VEVENT',
        `UID:${f(start)}-${r.rival.replace(/\W/g, '')}@belgrano`,
        `DTSTAMP:${f(new Date())}`,
        `DTSTART:${f(start)}`,
        `DTEND:${f(end)}`,
        `SUMMARY:${title}`,
        `DESCRIPTION:${r.league}${t ? '' : ' · horario a confirmar'}`,
        r.where === 'Local' ? 'LOCATION:Estadio Julio César Villagra\\, Arturo Orgaz 510\\, Córdoba' : '',
        'END:VEVENT',
      ]
        .filter(Boolean)
        .join('\r\n')
    })
    .filter(Boolean)
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Club Atletico Belgrano//Fixture//ES', 'X-WR-CALNAME:Belgrano · Fixture', ...ev, 'END:VCALENDAR'].join('\r\n')
}

export function downloadIcs(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'belgrano-fixture.ics'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
