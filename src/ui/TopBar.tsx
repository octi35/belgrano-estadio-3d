import { ABONO_INFO, MATCHES } from '../data/club'
import { useTicketStore, type Mode } from '../store/useTicketStore'
import { Crest } from './common'

export function TopBar() {
  const mode = useTicketStore((s) => s.mode)
  const setMode = useTicketStore((s) => s.setMode)
  const matchId = useTicketStore((s) => s.matchId)
  const phase = useTicketStore((s) => s.phase)
  const setCompareOpen = useTicketStore((s) => s.setCompareOpen)
  const match = MATCHES.find((m) => m.id === matchId)!
  const locked = phase === 'checkout' || phase === 'ticket'

  const tab = (m: Mode, label: string) => (
    <button
      onClick={() => !locked && setMode(m)}
      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition sm:px-4 sm:text-sm ${
        mode === m ? 'bg-celeste text-ink' : 'text-white/70 hover:text-white'
      }`}
    >
      {label}
    </button>
  )

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 bg-gradient-to-b from-ink/60 to-transparent p-3 pb-10 sm:p-4 sm:pb-12">
      <a href="#/" className="pointer-events-auto flex items-center gap-2.5" aria-label="Volver al inicio">
        <Crest />
        <div className="leading-tight">
          <div className="hidden whitespace-nowrap font-display text-base font-bold tracking-wider min-[480px]:block sm:text-lg">EL GIGANTE DE ALBERDI</div>
          <div className="hidden text-[11px] text-white/60 sm:block">← Volver al sitio</div>
        </div>
      </a>

      <div className="glass pointer-events-auto absolute left-1/2 top-3 hidden -translate-x-1/2 rounded-full p-1 md:flex">
        {tab('partido', 'Partido')}
        {tab('abono', 'Abono')}
        {tab('socio', 'Hacete socio/a')}
        <button onClick={() => !locked && setCompareOpen(true)} className="ml-1 rounded-full bg-naranja px-3 py-1.5 text-xs font-semibold text-ink transition hover:brightness-110 sm:px-4 sm:text-sm">
          Comparar
        </button>
      </div>

      <div className="pointer-events-auto text-right leading-tight">
        <div className="hidden font-display text-sm font-bold tracking-wider text-celeste-2 sm:block sm:text-base">
          {mode === 'abono' ? ABONO_INFO.season.toUpperCase() : mode === 'socio' ? 'MÁS SOCIOS, MÁS PERTENENCIA' : `BELGRANO v ${match.rivalShort}`}
        </div>
        <div className="hidden text-[11px] text-white/60 sm:block">{mode === 'abono' ? 'Exclusivo socios/as' : mode === 'socio' ? 'Cuotas desde diciembre 2026' : `${match.date} · ${match.time} hs`}</div>
        <div className="flex flex-wrap justify-end gap-1 sm:gap-1.5">
          <AmbienceToggle />
          <CrowdToggle />
          <ViewToggle />
        </div>
      </div>
    </div>
  )
}

function AmbienceToggle() {
  const ambience = useTicketStore((s) => s.ambience)
  const setAmbience = useTicketStore((s) => s.setAmbience)
  return (
    <div className="glass mt-2 inline-flex rounded-full p-0.5 text-[11px] font-semibold" role="group" aria-label="Ambiente">
      {([['noche', 'Noche'], ['dia', 'Día']] as const).map(([v, label]) => (
        <button
          key={v}
          aria-pressed={ambience === v}
          onClick={() => setAmbience(v)}
          className={`rounded-full px-3 py-1 transition ${ambience === v ? 'bg-white text-ink' : 'text-white/70 hover:text-white'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function ViewToggle() {
  const view = useTicketStore((s) => s.view)
  const setView = useTicketStore((s) => s.setView)
  const phase = useTicketStore((s) => s.phase)
  if (phase !== 'overview') return null
  return (
    <div className="glass mt-2 inline-flex rounded-full p-0.5 text-[11px] font-semibold" role="group" aria-label="Punto de vista">
      {([['tv', 'TV'], ['tribuna', 'Tribuna'], ['cancha', 'Cancha'], ['aerea', 'Aérea']] as const).map(([v, label]) => (
        <button key={v} aria-pressed={view === v} onClick={() => setView(v)} className={`rounded-full px-3 py-1 transition ${view === v ? 'bg-white text-ink' : 'text-white/70 hover:text-white'}`}>
          {label}
        </button>
      ))}
    </div>
  )
}

function CrowdToggle() {
  const crowd = useTicketStore((s) => s.crowd)
  const setCrowd = useTicketStore((s) => s.setCrowd)
  return (
    <div className="glass mt-2 inline-flex rounded-full p-0.5 text-[11px] font-semibold" role="group" aria-label="Público">
      {([[true, 'Lleno'], [false, 'Vacío']] as const).map(([v, label]) => (
        <button key={label} aria-pressed={crowd === v} onClick={() => setCrowd(v)} className={`rounded-full px-3 py-1 transition ${crowd === v ? 'bg-white text-ink' : 'text-white/70 hover:text-white'}`}>
          {label}
        </button>
      ))}
    </div>
  )
}

export function MobileModeToggle() {
  const mode = useTicketStore((s) => s.mode)
  const setMode = useTicketStore((s) => s.setMode)
  return (
    <div className="glass flex rounded-full p-1 md:hidden">
      {(['partido', 'abono', 'socio'] as Mode[]).map((m) => (
        <button
          key={m}
          onClick={() => setMode(m)}
          className={`flex-1 rounded-full px-3 py-1.5 text-xs font-semibold ${mode === m ? 'bg-celeste text-ink' : 'text-white/70'}`}
        >
          {m === 'partido' ? 'Partido' : m === 'abono' ? 'Abono' : 'Socio/a'}
        </button>
      ))}
    </div>
  )
}

export function Disclaimer() {
  return (
    <div className="pointer-events-none absolute bottom-2 right-3 z-10 hidden text-[10px] text-white/60 [text-shadow:0_1px_3px_rgba(0,0,0,.8)] md:block">
      Concepto de diseño · no oficial · precios publicados por el club al 25/11/2026 · compra simulada · mapa © OpenStreetMap
    </div>
  )
}
