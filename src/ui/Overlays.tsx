import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { CONTACT, ENTRY_REQUIREMENTS } from '../data/club'
import { startCheckout } from '../lib/payments'
import { MAPS_URL, STREET_INFO } from '../data/info'
import { SECTOR_BY_ID, formatARS, fromPrice, pricesOf } from '../data/stadium'
import { availableCount, eventKey, isOnline, paymentsFor, priceLines, productName, seatLabel, useTicketStore } from '../store/useTicketStore'
import { Btn, Crest, Display, SeatingBadge } from './common'

/* ---------------- etiqueta al pasar sobre un sector ---------------- */
export function HoverTooltip() {
  const hovered = useTicketStore((s) => s.hovered)
  const pos = useTicketStore((s) => s.hoverPos)
  const mode = useTicketStore((s) => s.mode)
  const matchId = useTicketStore((s) => s.matchId)
  const phase = useTicketStore((s) => s.phase)
  if (!hovered || !pos || phase === 'seat') return null
  const s = SECTOR_BY_ID[hovered]
  const from = fromPrice(s, mode, matchId)
  return (
    <div className="pointer-events-none fixed z-30 -translate-x-1/2" style={{ left: pos.x, top: pos.y - 92 }}>
      <div className="glass rounded-lg px-3 py-2 shadow-xl">
        <div className="font-display text-base font-bold tracking-wider">{s.short}</div>
        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-white/70">
          {from === null ? (
            <span>{mode === 'partido' && s.id !== 'palcos' ? 'Solo con abono' : 'Precio a consultar'}</span>
          ) : (
            <>
              <span>
                desde <b className="text-white">{formatARS(from)}</b>
              </span>
              {mode === 'partido' && (
                <>
                  <span>·</span>
                  <span>{availableCount(s, eventKey(mode, matchId)).toLocaleString('es-AR')} disp.</span>
                </>
              )}
            </>
          )}
        </div>
        <SeatingBadge seating={s.seating} className="mt-1" />
      </div>
    </div>
  )
}

/* ---------------- calle elegida: qué hay y por dónde se entra ---------------- */
export function StreetCard() {
  const street = useTicketStore((s) => s.street)
  const hover = useTicketStore((s) => s.streetHover)
  const phase = useTicketStore((s) => s.phase)
  const setStreet = useTicketStore((s) => s.setStreet)
  const focus = useTicketStore((s) => s.focusSector)
  if (phase !== 'overview') return null
  if (!street)
    return hover ? (
      <div className="pointer-events-none absolute left-1/2 top-24 z-20 -translate-x-1/2 md:left-[calc(50%+190px)]">
        <div className="glass rounded-full px-4 py-1.5 font-display text-lg font-bold">{STREET_INFO[hover]?.name ?? hover}</div>
      </div>
    ) : null
  const info = STREET_INFO[street]
  return (
    <div className="pointer-events-none absolute inset-x-2 bottom-2 z-20 flex justify-end md:inset-x-auto md:bottom-auto md:right-4 md:top-28">
      <div className="glass pointer-events-auto w-full rounded-2xl p-4 sm:w-80" role="status">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] text-white/60">{info?.side ?? 'Barrio Alberdi'}</div>
            <div className="font-display text-3xl font-bold leading-none">{info?.name ?? street}</div>
          </div>
          <button onClick={() => setStreet(null)} aria-label="Cerrar" className="text-white/60 hover:text-white">
            ✕
          </button>
        </div>
        {info ? (
          <>
            {info.sectors.length > 0 && (
              <>
                <div className="mt-3 text-[11px] text-white/60">Tribunas que dan a esta calle</div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {info.sectors.map((id) => (
                    <button key={id} onClick={() => focus(id)} className="rounded-full bg-naranja px-3 py-1 text-xs font-semibold text-ink hover:brightness-110">
                      {SECTOR_BY_ID[id].name}
                    </button>
                  ))}
                </div>
              </>
            )}
            <ul className="mt-3 space-y-1 text-xs text-white/80">
              {info.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <p className="mt-3 text-[10px] leading-snug text-white/50">El club no publica un plano de puertas: el lado sugerido surge de la ubicación de cada tribuna. Confirmá tu puerta en el carnet.</p>
          </>
        ) : (
          <p className="mt-3 text-xs text-white/75">No da al estadio. Los ingresos están sobre Orgaz, Hualfin, La Rioja y La Tablada.</p>
        )}
        <a href={MAPS_URL} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs font-semibold text-celeste-2 underline underline-offset-4">
          Cómo llegar
        </a>
      </div>
    </div>
  )
}

/* ---------------- píldora inferior (como en el video) ---------------- */
export function BottomPill() {
  const st = useTicketStore()
  if (st.phase === 'checkout' || st.phase === 'ticket') return null
  const base = 'glass pointer-events-auto flex items-center gap-3 rounded-full py-1.5 pl-4 pr-1.5 text-xs shadow-2xl'
  const wrap = `pointer-events-none absolute inset-x-0 z-20 flex justify-center px-2 md:bottom-6 ${st.phase === 'seat' ? 'bottom-4' : 'bottom-[calc(48vh+14px)] md:left-[390px]'}`

  if (st.phase === 'overview') {
    if (st.street) return null
    return (
      <div className={wrap}>
        <div className={`${base} pr-4 text-white/75`}>
          <span className="h-2 w-2 animate-pulse rounded-full bg-naranja" />
          <span className="md:hidden">Tocá una tribuna o una calle</span>
          <span className="hidden md:inline">Tocá una tribuna para verla, o una calle para saber por dónde entrar</span>
        </div>
      </div>
    )
  }
  const sector = SECTOR_BY_ID[st.sectorId!]
  const key = eventKey(st.mode, st.matchId)
  const numbered = sector.seating === 'numbered'

  if (st.phase === 'seat') {
    const seat = numbered && st.viewSeat !== null ? seatLabel(sector, st.viewSeat) : sector.seating === 'standing' ? 'Vista de la popular' : 'Vista de referencia · ubicación libre'
    const price = pricesOf(sector, st.mode, st.matchId)?.[st.people[0]?.category ?? 'mayor']
    return (
      <div className={wrap}>
        <div className={base}>
          <div className="leading-tight">
            <div className="font-display text-sm font-bold tracking-wider">{sector.short} · {seat}</div>
            <div className="text-[10px] text-white/55">Arrastrá para mirar alrededor</div>
          </div>
          {price !== undefined && <span className="font-display text-base font-bold">{formatARS(price)}</span>}
          <Btn variant="ghost" className="!px-3 !py-1.5 text-xs" onClick={st.exitSeatView}>
            Volver
          </Btn>
          <Btn className="!px-4 !py-1.5 text-xs" onClick={st.goCheckout} disabled={st.people.length === 0 || price === undefined}>
            Comprar
          </Btn>
        </div>
      </div>
    )
  }
  return (
    <div className={wrap}>
      <div className={base}>
        <div className="leading-tight">
          <div className="font-display text-sm font-bold tracking-wider">{sector.short}</div>
          <div className="text-[10px] text-white/60">
            {numbered ? 'Butaca numerada' : sector.seating === 'standing' ? 'De pie · sin asiento' : 'Ubicación libre'} · {pricesOf(sector, st.mode, st.matchId) ? `${availableCount(sector, key).toLocaleString('es-AR')} disponibles` : sector.id === 'palcos' ? 'precio a consultar' : 'solo con abono'}
          </div>
        </div>
        <Btn variant="ghost" className="!px-3 !py-1.5 text-xs" onClick={st.backToOverview}>
          Todos los sectores
        </Btn>
      </div>
    </div>
  )
}

/* ---------------- checkout con Mercado Pago ---------------- */
export function Checkout() {
  const st = useTicketStore()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [nro, setNro] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const sector = SECTOR_BY_ID[st.sectorId!]
  const lines = priceLines(sector, st.mode, st.matchId, st.people, st.family)
  const options = paymentsFor(sector, st.mode)
  const online = options.filter(isOnline)
  const offline = options.filter((p) => !isOnline(p))
  const pay = online.find((p) => p.id === st.payment) ?? online[0]
  const total = lines.reduce((a, l) => a + Math.round(l.amount * (1 + (pay?.surcharge ?? 0))), 0)
  const valid = name.trim().length > 1 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && !!pay && st.mode !== 'socio'

  async function submit() {
    if (!pay) return
    setBusy(true)
    setError('')
    try {
      await startCheckout(
        { kind: 'entrada', mode: st.mode, matchId: st.matchId, sectorId: sector.id, people: st.people.map((p) => ({ category: p.category, seat: p.seat })), family: st.family, payment: pay.id },
        { name: name.trim(), email: email.trim(), member: nro },
      )
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal>
      <div className="flex items-center justify-between">
        <Display className="text-2xl">Confirmá tu compra</Display>
        <button onClick={st.exitSeatView} className="text-sm text-white/60 hover:text-white">
          ← Volver
        </button>
      </div>
      <div className="mt-1 text-xs text-white/55">
        {productName(sector, st.mode)} · {sector.name}
      </div>

      <div className="mt-4 space-y-1.5 rounded-xl bg-white/[0.04] p-3">
        {lines.map((l, i) => (
          <div key={i} className="flex justify-between gap-3 text-sm">
            <div>
              <div>{l.label}</div>
              <div className="text-[11px] text-white/50">{l.detail}</div>
            </div>
            <div className="font-semibold tabular-nums">{formatARS(l.amount)}</div>
          </div>
        ))}
      </div>

      {online.length > 0 ? (
        <div className="mt-4">
          <div className="mb-1.5 text-xs text-white/60">Pagás online con Mercado Pago</div>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {online.map((p) => (
              <button
                key={p.id}
                aria-pressed={pay?.id === p.id}
                onClick={() => st.setPayment(p.id)}
                className={`rounded-lg px-2.5 py-2 text-left text-[11px] font-semibold ${pay?.id === p.id ? 'bg-celeste text-ink' : 'bg-white/5 text-white/80'}`}
              >
                {p.id === '1p' ? 'Un pago (tarjeta, débito o dinero en cuenta)' : p.label}
                <span className={`block font-normal ${pay?.id === p.id ? 'text-ink/70' : 'text-white/50'}`}>
                  {p.installments > 1 ? `${p.installments} cuotas · ` : ''}
                  {p.surcharge > 0 ? `recargo ${Math.round(p.surcharge * 100)}%` : p.surcharge < 0 ? `${Math.round(-p.surcharge * 100)}% de descuento` : 'sin recargo'}
                </span>
              </button>
            ))}
          </div>
          {pay && pay.installments > 1 && (
            <div className="mt-1 text-[11px] text-white/55">
              {pay.installments} cuotas de {formatARS(total / pay.installments)}
            </div>
          )}
        </div>
      ) : (
        <p className="mt-4 rounded-lg bg-white/5 px-3 py-2.5 text-xs leading-snug text-white/75">
          El club publica este abono solo en sede o por teléfono ({CONTACT.phone}). No se puede pagar online.
        </p>
      )}
      {offline.length > 0 && (
        <details className="mt-2 text-[11px] text-white/55">
          <summary className="cursor-pointer">Otras formas de pago en sede ({offline.length})</summary>
          <ul className="mt-1 space-y-0.5">
            {offline.map((p) => (
              <li key={p.id}>
                {p.label} · {p.where}
                {p.surcharge ? ` · ${p.surcharge > 0 ? 'recargo' : 'descuento'} ${Math.round(Math.abs(p.surcharge) * 100)}%` : ''}
              </li>
            ))}
          </ul>
        </details>
      )}
      {st.mode === 'partido' && <p className="mt-3 rounded-lg bg-celeste/10 px-2.5 py-2 text-[11px] leading-snug text-celeste-2">{ENTRY_REQUIREMENTS}</p>}

      <div className="mt-4 grid gap-2">
        <Field label="Nombre y apellido" value={name} onChange={setName} placeholder="Ej: Ana Pérez" />
        <Field label="Email (para el comprobante de Mercado Pago)" value={email} onChange={setEmail} placeholder="ana@ejemplo.com" type="email" />
        <Field label="N° de socio/a" value={nro} onChange={setNro} placeholder="000000" />
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <div>
          <div className="text-[11px] text-white/55">Total</div>
          <div className="font-display text-3xl font-bold tabular-nums">{formatARS(total)}</div>
        </div>
        <button
          onClick={submit}
          disabled={!valid || busy}
          className="rounded-xl bg-[#0077b6] px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-[#00649a] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? 'Abriendo Mercado Pago…' : 'Pagar con Mercado Pago'}
        </button>
      </div>
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-500/15 px-3 py-2 text-xs text-red-200">{error}</p>}
      <p className="mt-3 text-[11px] leading-snug text-white/50">
        El precio y la butaca se validan en el servidor; la butaca queda reservada 30 minutos mientras pagás. Al volver de Mercado Pago ves tus entradas con QR.
      </p>
    </Modal>
  )
}

function Field({ label, value, onChange, placeholder, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return (
    <label className="block">
      <span className="text-[11px] text-white/60">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-0.5 w-full rounded-lg bg-white/5 px-3 py-2 text-sm outline-none ring-1 ring-white/10 placeholder:text-white/30 focus:ring-celeste/60"
      />
    </label>
  )
}

/* ---------------- entradas con QR ---------------- */
export function TicketView() {
  const order = useTicketStore((s) => s.order)
  const reset = useTicketStore((s) => s.reset)
  if (!order) return null
  return (
    <Modal wide>
      <div className="flex items-center justify-between gap-3">
        <div>
          <Display className="text-2xl">¡Listo! {order.mode === 'partido' ? 'Tu activación' : 'Tu abono'}</Display>
          <div className="text-xs text-white/55">
            Orden {order.id} · {order.payment} · {formatARS(order.total)}
          </div>
        </div>
        <Btn variant="light" onClick={reset}>
          Nueva compra
        </Btn>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {order.tickets.map((t) => (
          <div key={t.code} className="overflow-hidden rounded-2xl bg-white text-ink shadow-xl">
            <div className="flex items-center gap-2 bg-gradient-to-r from-[#0b1b33] to-[#14406e] px-4 py-3 text-white">
              <Crest size={28} />
              <div className="leading-tight">
                <div className="font-display text-sm font-bold tracking-wider">CLUB ATLÉTICO BELGRANO</div>
                <div className="text-[10px] text-white/70">El Gigante de Alberdi</div>
              </div>
            </div>
            <div className="flex gap-3 p-4">
              <div className="min-w-0 flex-1 space-y-1.5">
                <Info k="Evento" v={order.event} />
                <Info k="Sector" v={order.sector.name} />
                <Info k="Ubicación" v={t.seatLabel} strong />
                <Info k="Titular" v={t.holder} />
                <Info k="Tipo" v={t.category} />
              </div>
              <div className="flex shrink-0 flex-col items-center">
                <QRCodeSVG value={`BELGRANO-DEMO|${t.code}|${order.sector.id}|${t.seatLabel}|${order.event}`} size={104} fgColor="#0b1b33" />
                <div className="mt-1 font-mono text-[9px] text-ink/60">{t.code}</div>
              </div>
            </div>
            <div className="border-t border-dashed border-ink/20 px-4 py-2 text-[10px] text-ink/50">
              Entrada de demostración · sin validez · {seatLabel(order.sector) === t.seatLabel ? 'ingresá por el acceso del sector' : 'presentá el QR en tu acceso'}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  )
}

function Info({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div>
      <div className="text-[9px] font-semibold uppercase tracking-wider text-ink/45">{k}</div>
      <div className={`text-xs leading-snug ${strong ? 'font-display text-base font-bold' : 'font-medium'}`}>{v}</div>
    </div>
  )
}

function Modal({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-black/55 p-3 backdrop-blur-sm">
      <div className={`glass scroll-thin max-h-[92vh] w-full overflow-y-auto rounded-2xl p-5 ${wide ? 'max-w-3xl' : 'max-w-md'}`}>{children}</div>
    </div>
  )
}
