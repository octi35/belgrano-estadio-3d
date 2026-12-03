import { useEffect, useState } from 'react'
import {
  ABONOS, CATEGORIES, CATEGORY_LABEL, COMPARE_COLUMNS, COMPARE_ROWS, CUOTAS, CUOTA_OF, HOME_MATCHES, SOURCES, activationStats, type Category,
} from '../data/club'
import { SECTORS, formatARS } from '../data/stadium'
import { useTicketStore } from '../store/useTicketStore'
import { Btn, Display } from './common'
import { Source } from './Panel'

const MONTHS = 6

/** Comparador: cuánto cuesta un semestre activando partido a partido o con abono, según a cuántos vas. */
export function Compare() {
  const open = useTicketStore((s) => s.compareOpen)
  const close = useTicketStore((s) => s.setCompareOpen)
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close(false)
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, close])
  if (!open) return null
  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-black/60 p-2 backdrop-blur-sm sm:p-4" onClick={() => close(false)}>
      <div role="dialog" aria-modal="true" aria-label="Comparador" className="glass scroll-thin max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-2xl p-4 sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <Display className="text-3xl leading-none">¿Qué te conviene?</Display>
            <p className="mt-1 text-xs text-white/65">Con los valores publicados por el club. Elegí tu caso y mirá a partir de cuántos partidos rinde el abono.</p>
          </div>
          <button onClick={() => close(false)} className="rounded-full bg-white/10 px-3 py-1.5 text-sm hover:bg-white/20" aria-label="Cerrar comparador">
            ✕
          </button>
        </div>
        <Calculator />
        <Table />
      </div>
    </div>
  )
}

function Calculator() {
  const st = useTicketStore()
  const [sectorId, setSector] = useState(st.sectorId && activationStats(st.sectorId, 'mayor') && ABONOS[st.sectorId]?.kind === 'semestral' ? st.sectorId : 'cuellaralta')
  const [category, setCategory] = useState<Category>('mayor')
  const [n, setN] = useState(5)
  const [debito, setDebito] = useState(true)
  const [ya, setYa] = useState(false)

  const sector = SECTORS.find((s) => s.id === sectorId)!
  const cuota = CUOTAS.find((c) => c.id === CUOTA_OF[category])!
  const cuotaMes = debito ? cuota.debito : cuota.sinDebito
  const cuotas = ya ? 0 : cuotaMes * MONTHS
  const abono = ABONOS[sectorId].prices[category]
  const act = activationStats(sectorId, category)
  const anual = ABONOS[sectorId].kind === 'anual'
  const abonoSem = anual ? abono / 2 : abono
  const tActivar = act ? cuotas + act.avg * n : null
  const tAbono = cuotas + abonoSem
  const breakeven = act ? Math.ceil(abonoSem / act.avg) : null
  const abonoGana = tActivar === null || tAbono <= tActivar
  const max = Math.max(tAbono, act ? cuotas + act.avg * HOME_MATCHES : 0)

  const go = (mode: 'partido' | 'abono') => {
    st.setCompareOpen(false)
    st.setMode(mode)
    st.focusSector(sectorId)
  }

  return (
    <div className="mt-5 grid gap-4 md:grid-cols-[300px_1fr]">
      <div className="space-y-3 rounded-xl bg-white/[0.04] p-3.5">
        <label className="block text-[11px] text-white/60">
          Tribuna
          <select value={sectorId} onChange={(e) => setSector(e.target.value)} className="mt-1 w-full rounded-lg bg-white/10 px-2.5 py-2 text-sm text-white outline-none focus-visible:ring-2 focus-visible:ring-celeste [&>option]:bg-navy">
            {SECTORS.filter((s) => ABONOS[s.id]).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[11px] text-white/60">
          Categoría
          <select value={category} onChange={(e) => setCategory(e.target.value as Category)} className="mt-1 w-full rounded-lg bg-white/10 px-2.5 py-2 text-sm text-white outline-none focus-visible:ring-2 focus-visible:ring-celeste [&>option]:bg-navy">
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABEL[c]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[11px] text-white/60">
          <span className="flex justify-between">
            ¿A cuántos partidos de local vas? <b className="font-display text-base text-white tabular-nums">{n}</b>
          </span>
          <input type="range" min={1} max={HOME_MATCHES} value={n} onChange={(e) => setN(+e.target.value)} className="mt-1 w-full accent-[#6cc5e8]" />
          <span className="flex justify-between text-[10px] text-white/45">
            <span>1</span>
            <span>{HOME_MATCHES} (todos)</span>
          </span>
        </label>
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={ya} onChange={(e) => setYa(e.target.checked)} className="accent-[#6cc5e8]" /> Ya pago la cuota social (no sumarla)
        </label>
        {!ya && (
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={debito} onChange={(e) => setDebito(e.target.checked)} className="accent-[#6cc5e8]" /> Cuota con débito automático (−15%)
          </label>
        )}
        <p className="text-[10px] leading-snug text-white/50">
          Semestre de {MONTHS} cuotas{ya ? '' : ` de ${formatARS(cuotaMes)} (${cuota.label})`}. Cadete Mayor y Menor se equiparan a Adolescente e Infantil de forma orientativa; Jubilado/a usa la cuota Mayor porque su beneficio no está publicado.
        </p>
      </div>

      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Option
            title={`Activar ${n} ${n === 1 ? 'partido' : 'partidos'}`}
            total={tActivar}
            max={max}
            best={!abonoGana}
            lines={
              act
                ? [...(ya ? [] : [[`${MONTHS} cuotas sociales`, cuotas] as [string, number]]), [`${n} × ${formatARS(act.avg)} promedio`, act.avg * n]]
                : []
            }
            note={
              act
                ? `${act.min === act.max ? `Siempre ${formatARS(act.min)}` : `Entre ${formatARS(act.min)} y ${formatARS(act.max)}`} en ${act.count} ${act.count === 1 ? 'partido publicado' : 'partidos publicados'}. Sujeto a cupo.`
                : `El club no publicó activaciones para ${sector.name}: solo se accede con abono.`
            }
            action={act ? { label: 'Ver activaciones', onClick: () => go('partido') } : undefined}
          />
          <Option
            title="Abono"
            total={tAbono}
            max={max}
            best={abonoGana}
            lines={[...(ya ? [] : [[`${MONTHS} cuotas sociales`, cuotas] as [string, number]]), [anual ? 'Mitad del abono anual' : 'Abono Clausura 2026', abonoSem]]}
            note={anual ? `Abono anual de ${formatARS(abono)} (Apertura y Clausura), prorrateado a un semestre. Butaca propia.` : `Los ${HOME_MATCHES} partidos de local, con lugar asegurado en la tribuna.`}
            action={{ label: 'Ver el abono', onClick: () => go('abono') }}
          />
        </div>
        <div className="rounded-xl bg-celeste/10 px-4 py-3 ring-1 ring-celeste/30" aria-live="polite">
          <div className="font-display text-lg font-bold leading-tight">
            {breakeven === null
              ? `En ${sector.name} la única forma publicada de ir es con abono.`
              : breakeven > HOME_MATCHES
                ? `En ${sector.name}, con estos valores el abono no llega a amortizarse en un semestre.`
                : `En ${sector.name} el abono rinde a partir de ${breakeven} ${breakeven === 1 ? 'partido' : 'partidos'}.`}
          </div>
          {tActivar !== null && (
            <div className="mt-0.5 text-xs text-white/70">
              Yendo a {n}, {abonoGana ? `con abono ahorrás ${formatARS(tActivar - tAbono)}` : `activar te sale ${formatARS(tAbono - tActivar)} menos`} en el semestre.
            </div>
          )}
        </div>
        {act && <Bars n={n} setN={setN} avg={act.avg} abono={abonoSem} />}
        {!ya && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-white/65">
            ¿Todavía no sos socio/a?
            <Btn variant="light" className="!px-3 !py-1.5 text-xs" onClick={() => st.setMode('socio')}>
              Ver cuotas y beneficios
            </Btn>
          </div>
        )}
      </div>
    </div>
  )
}

function Option({
  title, total, max, best, lines, note, action,
}: { title: string; total: number | null; max: number; best: boolean; lines: [string, number][]; note: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div className={`flex flex-col rounded-xl p-3.5 ${best ? 'bg-naranja/10 ring-1 ring-naranja/60' : 'bg-white/[0.04]'}`}>
      <div className="flex items-center justify-between gap-2">
        <Display className="text-sm text-white/75">{title}</Display>
        {best && <span className="rounded-full bg-naranja px-2 py-0.5 text-[10px] font-bold text-ink">Te conviene</span>}
      </div>
      <div className="mt-1 font-display text-3xl font-bold tabular-nums">{total === null ? 'No disponible' : formatARS(total)}</div>
      {total !== null && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className={`h-full rounded-full transition-all ${best ? 'bg-naranja' : 'bg-celeste'}`} style={{ width: `${Math.min(100, (total / max) * 100)}%` }} />
        </div>
      )}
      <div className="mt-2 space-y-0.5 text-xs text-white/75">
        {lines.map(([l, v]) => (
          <div key={l} className="flex justify-between gap-2">
            <span>{l}</span>
            <span className="tabular-nums">{formatARS(v)}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 flex-1 text-[11px] leading-snug text-white/55">{note}</p>
      {action && (
        <Btn variant="ghost" className="mt-2 !px-3 !py-1.5 text-xs" onClick={action.onClick}>
          {action.label}
        </Btn>
      )}
    </div>
  )
}

/** Costo de activar 1..8 partidos contra la línea del abono. */
function Bars({ n, setN, avg, abono }: { n: number; setN: (v: number) => void; avg: number; abono: number }) {
  const top = Math.max(abono, avg * HOME_MATCHES) * 1.08
  return (
    <div className="rounded-xl bg-white/[0.04] p-3.5">
      <div className="mb-2 flex flex-wrap justify-between gap-x-3 text-[11px] text-white/60">
        <span>Activaciones acumuladas por cantidad de partidos</span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 bg-naranja" /> Abono {formatARS(abono)}
        </span>
      </div>
      <div className="relative flex h-28 items-end gap-1.5">
        {Array.from({ length: HOME_MATCHES }, (_, i) => {
          const v = avg * (i + 1)
          return (
            <button key={i} onClick={() => setN(i + 1)} aria-label={`${i + 1} partidos: ${formatARS(v)}`} title={`${i + 1}: ${formatARS(v)}`} className="flex h-full flex-1 items-end">
              <span className={`block w-full rounded-t ${i + 1 === n ? 'bg-celeste' : v > abono ? 'bg-celeste/30' : 'bg-celeste/55'}`} style={{ height: `${(v / top) * 100}%` }} />
            </button>
          )
        })}
        <div className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-naranja" style={{ bottom: `${(abono / top) * 100}%` }} />
      </div>
      <div className="mt-1 flex gap-1.5 text-center text-[10px] text-white/55">
        {Array.from({ length: HOME_MATCHES }, (_, i) => (
          <span key={i} className={`flex-1 ${i + 1 === n ? 'font-bold text-white' : ''}`}>
            {i + 1}
          </span>
        ))}
      </div>
    </div>
  )
}

function Table() {
  return (
    <div className="mt-6">
      <Display className="mb-2 text-lg">Qué incluye cada opción</Display>
      <div className="scroll-thin overflow-x-auto rounded-xl ring-1 ring-white/10">
        <table className="w-full min-w-[640px] border-collapse text-xs">
          <thead>
            <tr className="bg-white/[0.06] text-left">
              <th className="px-3 py-2 font-medium text-white/60" />
              {COMPARE_COLUMNS.map((c) => (
                <th key={c} className="px-3 py-2 font-display text-sm font-bold tracking-wide">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COMPARE_ROWS.map((r) => (
              <tr key={r.label} className="border-t border-white/10">
                <th scope="row" className="px-3 py-2 text-left font-medium text-white/75">
                  {r.label}
                </th>
                {r.cells.map((c, i) => (
                  <td key={i} className="px-3 py-2 text-white/85">
                    {c === true ? <span className="text-celeste-2">✓ Sí</span> : c === false ? <span className="text-white/35">No</span> : c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-white/50">
        Fuentes: <Source href={SOURCES.cuota}>cuota social</Source> <Source href={SOURCES.abonos}>abonos Clausura 2026</Source> <Source href={SOURCES.celeste}>Platea Celeste</Source>{' '}
        <Source href={SOURCES.ubicaciones}>ubicaciones</Source> <Source href={SOURCES.socios}>beneficios</Source>
      </p>
    </div>
  )
}
