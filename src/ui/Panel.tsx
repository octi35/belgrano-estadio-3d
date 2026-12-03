import { useState } from 'react'
import { ABONOS, ABONO_INFO, BENEFITS, CATEGORIES, CATEGORY_LABEL, CONTACT, CUOTAS, CUOTA_NOTES, ENTRY_REQUIREMENTS, HOME_MATCHES, MATCHES, SOURCES, type Category } from '../data/club'
import { SECTOR_STREET, STREET_INFO } from '../data/info'
import { SECTORS, SECTOR_BY_ID, formatARS, fromPrice, pricesOf, type Sector } from '../data/stadium'
import { MAX_PEOPLE, availableCount, eventKey, priceLines, productName, seatLabel, useTicketStore } from '../store/useTicketStore'
import { Btn, Display, SeatingBadge } from './common'
import { MobileModeToggle } from './TopBar'

export function Panel() {
  const phase = useTicketStore((s) => s.phase)
  const mode = useTicketStore((s) => s.mode)
  const street = useTicketStore((s) => s.street)
  const [open, setOpen] = useState(true)
  if (phase === 'checkout' || phase === 'ticket' || phase === 'seat') return null
  // plegado: queda un botón chico y el estadio a pantalla completa
  if (!open && phase === 'overview')
    return (
      <button
        onClick={() => setOpen(true)}
        className="glass absolute bottom-3 left-3 z-20 flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold shadow-xl md:bottom-auto md:left-4 md:top-20"
      >
        <span className="h-2 w-2 rounded-full bg-celeste" /> Entradas y precios
      </button>
    )
  return (
    <aside
      className={`glass absolute z-20 ${street ? 'hidden md:flex' : 'flex'} flex-col overflow-hidden
        inset-x-2 bottom-2 max-h-[42vh] rounded-2xl md:inset-x-auto md:bottom-auto md:left-4 md:top-20 md:max-h-[min(62vh,calc(100vh-7.5rem))] md:w-[300px]`}
    >
      {phase === 'overview' && (
        <button onClick={() => setOpen(false)} className="absolute right-2 top-2 z-10 grid h-7 w-7 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white" aria-label="Ocultar panel" title="Ocultar panel y ver el estadio">
          ✕
        </button>
      )}
      <div className="scroll-thin flex-1 overflow-y-auto px-3 pb-3 pt-3">
        {mode === 'socio' ? <SocioPanel /> : phase === 'overview' ? <Overview /> : <SectorDetail />}
      </div>
    </aside>
  )
}

function CompareButton() {
  const setOpen = useTicketStore((s) => s.setCompareOpen)
  return (
    <button
      onClick={() => setOpen(true)}
      className="flex w-full items-center justify-between rounded-xl bg-gradient-to-r from-celeste/25 to-celeste/5 px-3 py-2.5 text-left ring-1 ring-celeste/40 transition hover:from-celeste/40"
    >
      <span>
        <span className="block font-display text-base font-bold tracking-wide">¿Qué te conviene?</span>
        <span className="block text-[11px] text-white/65">Compará activar, abonarte o asociarte</span>
      </span>
      <span aria-hidden className="text-lg text-celeste-2">→</span>
    </button>
  )
}

export function Source({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="text-[11px] text-celeste-2 underline decoration-celeste/40 underline-offset-2 hover:text-white">
      {children}
    </a>
  )
}

/* ---------------- vista general ---------------- */
function Overview() {
  const mode = useTicketStore((s) => s.mode)
  const matchId = useTicketStore((s) => s.matchId)
  const setMatch = useTicketStore((s) => s.setMatch)
  const hovered = useTicketStore((s) => s.hovered)
  const setHover = useTicketStore((s) => s.setHover)
  const focus = useTicketStore((s) => s.focusSector)
  const key = eventKey(mode, matchId)

  return (
    <div className="space-y-3.5 pr-6">
      <MobileModeToggle />
      {mode === 'partido' ? (
        <section>
          <label htmlFor="match" className="mb-1 block font-display text-xs uppercase tracking-wider text-white/55">
            Partido
          </label>
          <select
            id="match"
            value={matchId}
            onChange={(e) => setMatch(e.target.value)}
            className="w-full cursor-pointer rounded-lg bg-white/[0.07] px-2.5 py-2 font-display text-[15px] font-bold tracking-wide outline-none ring-1 ring-white/10 focus:ring-celeste/60 [&>option]:bg-ink"
          >
            {MATCHES.map((m) => (
              <option key={m.id} value={m.id}>
                vs {m.rival} · {m.date}
              </option>
            ))}
          </select>
          <details className="mt-1.5 text-[11px] leading-snug text-white/55">
            <summary className="cursor-pointer select-none text-white/60 hover:text-white">Cómo funciona la activación</summary>
            <p className="mt-1">
              Valores publicados por el club en cada partido de local del Clausura 2026 (el fixture 2027 todavía no fue anunciado). La activación es exclusiva para socios/as al día sin abono, desde 48 hs antes y con cupo. {ENTRY_REQUIREMENTS}
            </p>
          </details>
        </section>
      ) : (
        <AbonoInfo />
      )}

      <section>
        <div className="mb-1 font-display text-xs uppercase tracking-wider text-white/55">Tribunas · tocá una para verla</div>
        <div className="space-y-1">
          {SECTORS.map((s) => {
            const from = fromPrice(s, mode, matchId)
            return (
              <button
                key={s.id}
                onMouseEnter={() => setHover(s.id)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(s.id)}
                onBlur={() => setHover(null)}
                onClick={() => focus(s.id)}
                className={`w-full rounded-lg px-2.5 py-1.5 text-left transition ${hovered === s.id ? 'bg-white/10 ring-1 ring-celeste/40' : 'bg-white/[0.03] hover:bg-white/[0.07]'} ${from === null ? 'opacity-60' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-display text-[15px] font-bold tracking-wide">{s.name}</div>
                  {from === null ? (
                    <div className="text-right text-[11px] text-white/60">{s.id === 'palcos' ? 'A consultar' : 'Solo con abono'}</div>
                  ) : (
                    <div className="text-right font-display text-[15px] font-bold text-celeste-2">
                      <span className="mr-1 text-[10px] font-medium text-white/50">desde</span>
                      {formatARS(from)}
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-white/45">{s.side.split(' · ')[0]}</span>
                  <span className="text-[10px] text-white/50">
                    {mode === 'abono' ? (!ABONOS[s.id] ? '' : ABONOS[s.id].kind === 'anual' ? 'anual' : 'semestral') : from === null ? '' : `${availableCount(s, key).toLocaleString('es-AR')} disp.*`}
                  </span>
                </div>
              </button>
            )
          })}
        </div>
        <div className="mt-3">
          <CompareButton />
        </div>
        <p className="mt-2 text-[10px] text-white/45">
          {mode === 'partido' ? '* Disponibilidad simulada: el club no publica cupos por sector. ' : ''}
          <Source href={mode === 'partido' ? SOURCES.ubicaciones : SOURCES.abonos}>Fuente: belgrano.com.ar</Source>
        </p>
      </section>
    </div>
  )
}

function AbonoInfo() {
  return (
    <section className="space-y-3">
      <div>
        <Display className="text-xl">{ABONO_INFO.season}</Display>
        <p className="text-xs text-white/60">
          Todos los partidos de local de la fase regular ({HOME_MATCHES} en el Clausura 2026). Exclusivo para socios/as. {ABONO_INFO.note}
        </p>
      </div>
      <details className="group rounded-xl bg-white/[0.03] px-3 py-2">
        <summary className="cursor-pointer list-none text-xs font-semibold">
          Prioridades de venta <span className="float-right text-white/50 transition group-open:rotate-180">▾</span>
        </summary>
        <div className="mt-2 space-y-1">
          {ABONO_INFO.priorities.map((p, i) => (
            <div key={p.p} className="flex gap-2 rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-xs">
              <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold ${i === 3 ? 'bg-naranja text-ink' : 'bg-white/10'}`}>{i + 1}</span>
              <div>
                <div className="font-semibold">{p.when}</div>
                <div className="text-white/60">{p.who}</div>
              </div>
            </div>
          ))}
        </div>
      </details>
      <p className="rounded-lg bg-celeste/10 px-2.5 py-2 text-[11px] leading-snug text-celeste-2">{ABONO_INFO.family}</p>
    </section>
  )
}

/* ---------------- hacete socio/a ---------------- */
function SocioPanel() {
  const [debito, setDebito] = useState(true)
  const [sel, setSel] = useState('mayor')
  const [all, setAll] = useState(false)
  const c = CUOTAS.find((x) => x.id === sel)!
  const price = debito ? c.debito : c.sinDebito
  return (
    <div className="space-y-4">
      <MobileModeToggle />
      <div>
        <Display className="text-3xl leading-none">Hacete socio/a</Display>
        <p className="mt-1.5 text-xs leading-snug text-white/70">Más socios, más pertenencia. El alta es 100% online en el sitio oficial. Valores vigentes desde diciembre de 2026.</p>
      </div>
      <div className="flex rounded-full bg-white/5 p-1 text-xs font-semibold" role="group" aria-label="Forma de pago de la cuota">
        {([true, false] as const).map((v) => (
          <button key={String(v)} aria-pressed={debito === v} onClick={() => setDebito(v)} className={`flex-1 rounded-full py-1.5 ${debito === v ? 'bg-white text-ink' : 'text-white/70'}`}>
            {v ? 'Con débito (−15%)' : 'Sin débito'}
          </button>
        ))}
      </div>
      <div className="space-y-1.5">
        {CUOTAS.map((x) => (
          <button
            key={x.id}
            aria-pressed={sel === x.id}
            onClick={() => setSel(x.id)}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition ${sel === x.id ? 'bg-celeste/15 ring-1 ring-celeste/50' : 'bg-white/[0.03] hover:bg-white/[0.07]'}`}
          >
            <span>
              <span className="block font-display text-base font-bold tracking-wide">{x.label}</span>
              <span className="block text-[11px] text-white/55">{x.people > 1 ? `${x.detail} · ${formatARS((debito ? x.debito : x.sinDebito) / x.people)} c/u${x.id === 'gf5' ? ' o menos' : ''}` : x.detail}</span>
            </span>
            <span className="font-display text-lg font-bold tabular-nums text-celeste-2">{formatARS(debito ? x.debito : x.sinDebito)}</span>
          </button>
        ))}
      </div>
      <ul className="space-y-1 text-[11px] leading-snug text-white/60">
        {CUOTA_NOTES.map((n) => (
          <li key={n} className="flex gap-1.5">
            <span className="text-celeste">•</span>
            {n}
          </li>
        ))}
      </ul>
      <div>
        <Display className="mb-1.5 text-sm text-white/60">Beneficios</Display>
        <div className="grid grid-cols-2 gap-1.5">
          {(all ? BENEFITS : BENEFITS.slice(0, 6)).map((b) => (
            <div key={b.title} className="rounded-lg bg-white/[0.04] px-2.5 py-2">
              <div className="text-xs font-semibold">{b.title}</div>
              <div className="text-[11px] leading-snug text-white/55">{b.detail}</div>
            </div>
          ))}
        </div>
        {!all && (
          <button onClick={() => setAll(true)} className="mt-1.5 w-full rounded-lg border border-dashed border-white/20 py-1.5 text-xs font-semibold text-white/70 hover:text-white">
            Ver {BENEFITS.length - 6} beneficios más
          </button>
        )}
      </div>
      <CompareButton />
      <div className="space-y-0.5 text-[11px] text-white/60">
        <div>{CONTACT.sede}</div>
        <div>{CONTACT.hours}</div>
        <div>
          <a className="hover:text-white" href={`tel:${CONTACT.phone.replace(/ /g, '')}`}>{CONTACT.phone}</a> · WhatsApp{' '}
          <a className="hover:text-white" href={CONTACT.whatsappUrl} target="_blank" rel="noreferrer">{CONTACT.whatsapp}</a>
        </div>
        <Source href={SOURCES.cuota}>Fuente de los valores</Source>
      </div>
      <div className="sticky -bottom-4 -mx-4 space-y-2 border-t border-white/10 bg-[#080e1a] px-4 pb-5 pt-3">
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-white/60">{c.label} · por mes</span>
          <span className="font-display text-2xl font-bold tabular-nums">{formatARS(price)}</span>
        </div>
        <a
          href={SOURCES.alta}
          target="_blank"
          rel="noreferrer"
          className="block rounded-full bg-naranja px-4 py-2 text-center text-sm font-semibold text-ink shadow-[0_0_24px_rgba(255,122,46,.35)] hover:brightness-110"
        >
          Asociarme en el sitio oficial ↗
        </a>
      </div>
    </div>
  )
}

/* ---------------- sector elegido ---------------- */
function SectorDetail() {
  const st = useTicketStore()
  const sector = SECTOR_BY_ID[st.sectorId!]
  const key = eventKey(st.mode, st.matchId)
  const prices = pricesOf(sector, st.mode, st.matchId)
  const avail = availableCount(sector, key)
  const numbered = sector.seating === 'numbered'
  const anual = ABONOS[sector.id]?.kind === 'anual'
  const uniform = prices ? new Set(Object.values(prices)).size === 1 : false
  const lines = priceLines(sector, st.mode, st.matchId, st.people, st.family)
  const total = lines.reduce((a, l) => a + l.amount, 0)
  const lastSeat = [...st.people].reverse().find((p) => p.seat !== undefined)?.seat ?? null
  const fill = Math.min(1, avail / (numbered ? Math.max(1, avail * 2.6) : sector.capacity))

  return (
    <div className="space-y-4">
      <button onClick={st.backToOverview} className="text-xs font-semibold text-celeste-2 hover:text-white">
        ← Todos los sectores
      </button>
      <div>
        <div className="flex items-start justify-between gap-2">
          <Display className="text-3xl leading-none">{sector.name}</Display>
          <SeatingBadge seating={sector.seating} className="mt-1 shrink-0" />
        </div>
        <div className="mt-1 text-xs text-white/55">{sector.side}</div>
        <p className="mt-2 text-xs leading-snug text-white/75">{sector.note}</p>
        {SECTOR_STREET[sector.id] && (
          <button onClick={() => st.setStreet(SECTOR_STREET[sector.id])} className="mt-2.5 flex w-full items-center justify-between rounded-lg bg-white/[0.05] px-3 py-2 text-left text-xs hover:bg-white/10">
            <span>
              Entrás por <b>{STREET_INFO[SECTOR_STREET[sector.id]].name}</b>
            </span>
            <span className="text-celeste-2">Ver calle</span>
          </button>
        )}
      </div>

      {prices ? (
        <>
          <div>
            <div className="mb-1 flex justify-between text-[11px] text-white/60">
              <span>{numbered ? 'Butacas libres' : 'Lugares disponibles'} (simulado)</span>
              <span className="font-semibold text-white">{avail.toLocaleString('es-AR')}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-naranja" style={{ width: `${Math.max(4, fill * 100)}%` }} />
            </div>
          </div>
          <PriceTable sector={sector} />
        </>
      ) : sector.id === 'palcos' ? (
        <div className="space-y-2 rounded-xl bg-celeste/10 px-3 py-3 ring-1 ring-celeste/30">
          <div className="text-sm font-semibold">Precio a consultar</div>
          <p className="text-xs leading-snug text-white/75">El club no publica el valor de los palcos. Se contratan en la sede.</p>
          <div className="flex flex-wrap gap-3 text-xs font-semibold text-celeste-2">
            <a href={CONTACT.whatsappUrl} target="_blank" rel="noreferrer" className="underline underline-offset-4">WhatsApp {CONTACT.whatsapp}</a>
            <a href={`tel:${CONTACT.phone.replace(/ /g, '')}`} className="underline underline-offset-4">{CONTACT.phone}</a>
          </div>
        </div>
      ) : (
        <div className="space-y-2 rounded-xl bg-naranja/10 px-3 py-3 ring-1 ring-naranja/40">
          <div className="text-sm font-semibold">Sin activación para este partido</div>
          <p className="text-xs leading-snug text-white/75">El club no publicó activaciones para {sector.name} en esta fecha. Se ingresa con abono.</p>
          <Btn variant="light" className="!px-3 !py-1.5 text-xs" onClick={() => st.setMode('abono')}>
            Ver el abono de {sector.name}
          </Btn>
        </div>
      )}

      {prices && (
        <>
          {numbered ? (
            <div>
              <Display className="mb-1.5 text-sm text-white/60">Tus butacas</Display>
              <div className="mb-2 flex gap-3 text-[11px] text-white/60">
                <Legend c="bg-naranja" t="Libre" />
                <Legend c="bg-[#1b2633] ring-1 ring-white/20" t="Ocupada" />
                <Legend c="bg-white" t="Tu selección" />
              </div>
              {st.people.length === 0 && (
                <p className="rounded-lg border border-dashed border-white/20 px-3 py-3 text-center text-xs text-white/60">
                  Tocá una butaca naranja en el estadio para elegirla. Podés elegir hasta {MAX_PEOPLE}.
                </p>
              )}
            </div>
          ) : (
            <Display className="text-sm text-white/60">{sector.seating === 'standing' ? 'Personas (de pie, sin asiento)' : 'Personas (ubicación libre)'}</Display>
          )}

          <div className="space-y-1.5">
            {st.people.map((p, i) => (
              <div key={p.id} className="flex items-center gap-2 rounded-xl bg-white/[0.04] px-2.5 py-2">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/10 text-[11px] font-bold">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold">{seatLabel(sector, p.seat)}</div>
                  {uniform ? (
                    <div className="text-[11px] text-white/55">Precio único socio/a</div>
                  ) : (
                    <select
                      aria-label={`Categoría de la persona ${i + 1}`}
                      value={p.category}
                      onChange={(e) => st.setCategory(p.id, e.target.value as Category)}
                      className="mt-0.5 w-full rounded bg-transparent text-[11px] text-white/70 outline-none focus-visible:ring-1 focus-visible:ring-celeste [&>option]:bg-navy"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {CATEGORY_LABEL[c]}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <div className="text-right font-display text-base font-bold tabular-nums">{formatARS(lines[i].amount)}</div>
                <button onClick={() => st.removePerson(p.id)} className="ml-1 text-white/50 hover:text-white" aria-label={`Quitar persona ${i + 1}`}>
                  ✕
                </button>
              </div>
            ))}
            {!numbered && st.people.length < MAX_PEOPLE && (
              <button onClick={() => st.addPerson()} className="w-full rounded-xl border border-dashed border-white/20 py-2 text-xs font-semibold text-white/70 hover:border-celeste/50 hover:text-white">
                + Agregar persona
              </button>
            )}
          </div>

          {st.mode === 'abono' && ABONOS[sector.id]?.family && (
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-celeste/10 px-3 py-2.5">
              <input type="checkbox" checked={st.family} onChange={(e) => st.setFamily(e.target.checked)} className="mt-0.5 accent-[#6cc5e8]" />
              <span className="text-xs leading-snug">
                <b>Grupo Familiar</b>
                <br />
                <span className="text-white/65">Titular paga Mayor. Cada adicional, el 50% de su categoría.</span>
              </span>
            </label>
          )}
          {st.mode === 'abono' && !ABONOS[sector.id]?.family && (
            <p className="text-[11px] text-white/50">
              {anual ? 'Incluye Apertura y Clausura 2026, sin playoffs. ' : ''}El descuento por Grupo Familiar no aplica en {sector.name}.
            </p>
          )}

          <div className="sticky -bottom-4 -mx-4 space-y-2 border-t border-white/10 bg-[#080e1a] px-4 pb-5 pt-3">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-white/60">{productName(sector, st.mode)}</span>
              <span className="font-display text-2xl font-bold tabular-nums">{formatARS(total)}</span>
            </div>
            <div className="flex gap-2">
              <Btn variant="ghost" className="flex-1" onClick={() => st.enterSeatView(numbered ? lastSeat : null)} disabled={numbered && lastSeat === null}>
                {numbered ? 'Ver desde mi butaca' : 'Ver vista del sector'}
              </Btn>
              <Btn className="flex-1" onClick={st.goCheckout} disabled={st.people.length === 0}>
                Continuar
              </Btn>
            </div>
          </div>
        </>
      )}
      {!prices && (sector.id === 'palcos' || !numbered) && (
        <Btn variant="ghost" className="w-full" onClick={() => st.enterSeatView(sector.id === 'palcos' ? lastSeat ?? 122 : null)}>
          {sector.id === 'palcos' ? 'Ver desde un palco' : 'Ver vista del sector'}
        </Btn>
      )}
    </div>
  )
}

function Legend({ c, t }: { c: string; t: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2.5 w-2.5 rounded-sm ${c}`} />
      {t}
    </span>
  )
}

function PriceTable({ sector }: { sector: Sector }) {
  const mode = useTicketStore((s) => s.mode)
  const matchId = useTicketStore((s) => s.matchId)
  const prices = pricesOf(sector, mode, matchId)!
  const a = ABONOS[sector.id] ?? { kind: 'anual' as const }
  const uniform = new Set(Object.values(prices)).size === 1
  const rows: [string, number][] = uniform ? [[mode === 'partido' ? 'Precio único' : 'Socio/a', prices.mayor]] : CATEGORIES.map((c) => [CATEGORY_LABEL[c], prices[c]])
  const empresa = ABONOS[sector.id]?.empresa
  if (mode !== 'partido' && empresa) rows.push(['Empresa', empresa])
  const match = MATCHES.find((m) => m.id === matchId)!
  return (
    <div className="rounded-xl bg-white/[0.03] p-3">
      <div className="mb-1.5 flex justify-between gap-2 text-[11px] text-white/55">
        <span>{mode === 'partido' ? `Activación vs ${match.rival}` : a.kind === 'anual' ? 'Abono anual 2026' : 'Abono semestral'}</span>
        <Source href={mode === 'partido' ? SOURCES.ubicaciones : a.kind === 'anual' ? SOURCES.celeste : SOURCES.abonos}>Fuente</Source>
      </div>
      {rows.map(([l, v]) => (
        <div key={l} className="flex justify-between py-0.5 text-sm">
          <span>{l}</span>
          <span className="font-semibold tabular-nums">{formatARS(v)}</span>
        </div>
      ))}
    </div>
  )
}
