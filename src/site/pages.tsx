import { CuotaPay } from './pay'
import { downloadIcs, fixtureIcs } from './account'
import { useCallback, useEffect, useRef, useState } from 'react'
import { BENEFITS, CONTACT, CUOTAS, CUOTA_NOTES, SOURCES } from '../data/club'
import { AREAS, BOARD, COMMUNITY, DOCS, EVENTS, EXPERIENCES, FILIAL_DISCOUNTS, NEXT_EVENT, NUMBERS, OFFICIAL, PANEL_FEATURES, PLACES, SPORTS, TIMELINE, YOUTH } from '../data/info'
import { formatARS } from '../data/stadium'
import web from '../data/web.json'
import { useTicketStore } from '../store/useTicketStore'
import { fmtDate, useArticle, useCategories } from './news'
import { Cta, Ext, NewsGrid, PageHead, Section } from './parts'
import { go } from './router'

interface Player { slug: string; n: string; name: string; last: string; pos: string; img: string; pj?: string; as?: string; g?: string; born?: string; h?: string; nat?: string; from?: string }
interface Game { date: string; time: string; where: string; rival: string; res: string; logo: string }
const W = web as unknown as { masculino: Player[]; femenino: Player[]; fixture: { league: string; rows: Game[] }[]; sedes: { name: string; area: string[] }[]; videos: { title: string; date: string; link: string; img: string }[]; updated: string }

/* ================================================================== inicio */
export function Home({ onHero }: { onHero: (visible: boolean) => void }) {
  const hero = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => onHero(e.isIntersecting), { threshold: 0.02 })
    if (hero.current) io.observe(hero.current)
    return () => io.disconnect()
  }, [onHero])
  const setMode = useTicketStore((s) => s.setMode)
  const toStadium = (mode: 'partido' | 'abono' | 'socio', compare = false) => {
    setMode(mode)
    if (compare) useTicketStore.getState().setCompareOpen(true)
    go('estadio')
  }
  return (
    <>
      <div ref={hero} className="relative -mt-16 flex min-h-[100svh] flex-col justify-end">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(4,6,11,.82)_0%,rgba(4,6,11,.35)_46%,transparent_70%),linear-gradient(0deg,#070b13_0%,transparent_32%)]" />
        <div className="relative mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6 sm:pb-20">
          <h1 className="max-w-3xl font-display text-[clamp(3.4rem,10vw,8.5rem)] font-extrabold uppercase leading-[0.84] tracking-tight">
            El Gigante
            <br />
            <span className="text-celeste">campeón</span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-white/80">Recorré el Villagra en 3D, mirá la cancha desde tu lugar y elegí entre activar, abonarte o asociarte.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Cta href="#/estadio">Entrar al estadio</Cta>
            <button onClick={() => toStadium('socio')} className="inline-flex items-center rounded-md px-5 py-3 text-sm font-semibold ring-1 ring-white/30 transition hover:bg-white/10">
              Asociarme
            </button>
          </div>
        </div>
      </div>

      <NextUp />

      <Section title="Noticias" more={['Ver todas', '#/noticias']} tone="light">
        <NewsGrid count={5} feature />
      </Section>

      <Section title="Tu lugar en el Gigante">
        <div className="grid gap-4 md:grid-cols-3">
          {([
            ['Activar un partido', 'Sos socio/a y no tenés abono. Con cupo, desde 48 hs antes.', () => toStadium('partido')],
            ['Abonarte', 'Todos los partidos de local de la fase regular, con lugar asegurado.', () => toStadium('abono')],
            ['Comparar', 'Calculá desde cuántos partidos te conviene el abono.', () => toStadium('abono', true)],
          ] as const).map(([t, d, f]) => (
            <button key={t} onClick={f} className="group rounded-md bg-white/[0.05] p-6 text-left transition hover:bg-marca">
              <div className="font-display text-2xl font-bold uppercase">{t}</div>
              <p className="mt-2 text-sm leading-relaxed text-white/70 group-hover:text-white">{d}</p>
            </button>
          ))}
        </div>
        <dl className="mt-14 grid grid-cols-2 gap-x-6 gap-y-8 border-t border-white/10 pt-10 md:grid-cols-4">
          {NUMBERS.map((x) => (
            <div key={x.l}>
              <dt className="sr-only">{x.l}</dt>
              <dd className="font-display text-5xl font-extrabold tabular-nums text-celeste sm:text-6xl">{x.n}</dd>
              <dd className="mt-1 text-sm text-white/65">{x.l}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title="Plantel" more={['Ver completo', '#/futbol/masculino']} tone="celeste">
        <div tabIndex={0} role="region" aria-label="Carrusel, deslizá para ver más" className="scroll-thin -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-3 outline-none focus-visible:ring-2 focus-visible:ring-celeste sm:-mx-6 sm:px-6">
          {['lucas-zelarayan', 'lucas-passerini', 'thiago-cardozo', 'santiago-longo', 'nicolas-fernandez', 'franco-vazquez', 'lisandro-lopez', 'ramiro-hernandes']
            .map((s) => W.masculino.find((p) => p.slug === s))
            .filter((p): p is Player => !!p)
            .map((p) => (
              <div key={p.slug} className="w-56 shrink-0 snap-start">
                <PlayerCard p={p} />
              </div>
            ))}
        </div>
      </Section>

      <Section title="Videos" more={['Canal de YouTube', 'https://www.youtube.com/channel/UCiDuKICUFaGH8RLPH81PcgA']}>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {W.videos.slice(0, 4).map((v) => (
            <Ext key={v.link} href={v.link} className="group block">
              <div className="relative aspect-video overflow-hidden rounded-md bg-navy">
                {v.img && <img src={v.img} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />}
                <span className="absolute bottom-2 left-2 grid h-9 w-9 place-items-center rounded-full bg-ink/80 pl-0.5 text-sm" aria-hidden>▶</span>
              </div>
              <h3 className="mt-2.5 font-display text-lg font-bold leading-tight group-hover:underline">{v.title}</h3>
            </Ext>
          ))}
        </div>
      </Section>
    </>
  )
}

function NextUp() {
  const last = W.fixture.find((f) => /Playoffs/.test(f.league))?.rows.slice(-1)[0]
  const days = Math.ceil((new Date(NEXT_EVENT.date).getTime() - Date.now()) / 864e5)
  return (
    <div className="bg-[#070b13]">
      <div className="mx-auto grid max-w-7xl gap-px overflow-hidden px-4 pb-14 sm:px-6 md:grid-cols-[1.4fr_1fr]">
        <div className="relative rounded-t-md bg-marca p-6 sm:p-8 md:rounded-l-md md:rounded-tr-none">
          <div className="text-sm font-semibold text-white/80">{NEXT_EVENT.kicker}</div>
          <div className="mt-1 font-display text-4xl font-extrabold uppercase leading-none sm:text-5xl">{NEXT_EVENT.title}</div>
          <div className="mt-3 text-sm">{NEXT_EVENT.detail}. {NEXT_EVENT.note}</div>
          {days > 0 && (
            <div className="mt-5 font-display text-lg font-bold">
              Faltan <span className="text-3xl tabular-nums">{days}</span> días
            </div>
          )}
        </div>
        <div className="rounded-b-md bg-navy p-6 sm:p-8 md:rounded-r-md md:rounded-bl-none">
          <div className="text-sm font-semibold text-white/60">Último partido</div>
          {last && (
            <>
              <div className="mt-3 flex items-center gap-4">
                <img src={last.logo} alt="" className="h-14 w-14 object-contain" loading="lazy" />
                <div className="font-display text-4xl font-extrabold tabular-nums">2 – 2</div>
                <img src="/escudo.png" alt="" className="h-14 w-14" />
              </div>
              <div className="mt-3 text-sm text-white/75">Vélez 3-1 por penales, octavos del Clausura. {last.date}.</div>
            </>
          )}
          <a href="#/futbol/fixture" className="mt-4 inline-block text-sm font-semibold underline decoration-celeste decoration-2 underline-offset-4">Ver fixture</a>
        </div>
      </div>
    </div>
  )
}

/* ================================================================== noticias */
export function News() {
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [q, setQ] = useState('')
  const [search, setSearch] = useState('')
  const [cat, setCat] = useState(0)
  const cats = useCategories()
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(q.trim())
      setPage(1)
    }, 400)
    return () => clearTimeout(t)
  }, [q])
  const onPages = useCallback((n: number) => setPages(n), [])
  return (
    <>
      <PageHead title="Noticias" lead="Todo lo que publica el club, al momento." />
      <Section tone="light">
        <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-center">
          <label className="sr-only" htmlFor="buscar">Buscar noticias</label>
          <input id="buscar" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar noticias" className="rounded-md bg-white px-4 py-2.5 text-sm ring-1 ring-ink/15 outline-none focus-visible:ring-2 focus-visible:ring-marca md:w-64" />
          <div className="scroll-thin flex gap-1.5 overflow-x-auto">
            {[{ id: 0, name: 'Todas' }, ...(cats.state === 'ok' ? cats.data : [])].map((c) => (
              <button key={c.id} aria-pressed={cat === c.id} onClick={() => { setCat(c.id); setPage(1) }} className={`whitespace-nowrap rounded-md px-3 py-2 text-xs font-semibold ${cat === c.id ? 'bg-ink text-white' : 'bg-white text-ink/75 hover:text-ink'}`}>
                {c.name}
              </button>
            ))}
          </div>
        </div>
        <NewsGrid count={12} page={page} search={search} cat={cat} onPages={onPages} />
        <div className="mt-10 flex items-center justify-center gap-3 text-sm">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-md bg-white px-4 py-2 font-semibold disabled:opacity-40">Anteriores</button>
          <span className="tabular-nums">{page} de {pages}</span>
          <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="rounded-md bg-white px-4 py-2 font-semibold disabled:opacity-40">Siguientes</button>
        </div>
      </Section>
    </>
  )
}

export function ArticlePage({ id }: { id: string }) {
  const a = useArticle(id)
  if (a.state === 'loading') return <div className="mx-auto max-w-3xl px-4 py-28 text-sm text-white/60">Cargando la noticia</div>
  if (a.state === 'error')
    return (
      <div className="mx-auto max-w-3xl px-4 py-28">
        <p>No encontramos esta noticia.</p>
        <a href="#/noticias" className="mt-3 inline-block underline">Volver a noticias</a>
      </div>
    )
  const n = a.data
  return (
    <>
      <div className="bg-ink">
        <div className="mx-auto max-w-4xl px-4 pb-10 pt-12 sm:px-6">
          <a href="#/noticias" className="text-sm text-celeste-2 hover:text-white">← Noticias</a>
          <div className="mt-6 text-sm font-semibold text-celeste">{n.cat}</div>
          <h1 className="mt-1 font-display text-4xl font-extrabold leading-[0.98] sm:text-6xl">{n.title}</h1>
          <div className="mt-4 text-sm text-white/60">{fmtDate(n.date)}</div>
        </div>
      </div>
      <div className="bg-[#eef4f8] text-ink">
        {n.img && <img src={n.img} alt="" className="mx-auto max-h-[520px] w-full max-w-5xl object-cover" />}
        <article className="prose-cab mx-auto max-w-[68ch] px-4 py-12 sm:px-6" dangerouslySetInnerHTML={{ __html: n.html }} />
        <p className="mx-auto max-w-[68ch] px-4 pb-16 text-sm opacity-70 sm:px-6">
          Publicado por el club en <Ext href={n.link} className="underline">belgrano.com.ar</Ext>.
        </p>
      </div>
    </>
  )
}

/* ================================================================== fútbol */
const FUT: [string, string][] = [['Masculino', '#/futbol/masculino'], ['Femenino', '#/futbol/femenino'], ['Fixture', '#/futbol/fixture'], ['Formativas', '#/futbol/formativas'], ['Escuelas', '#/futbol/escuelas']]

function PlayerCard({ p, onOpen }: { p: Player; onOpen?: () => void }) {
  const body = (
    <>
      <div className="relative aspect-[3/4] overflow-hidden rounded-md bg-ink">
        <div aria-hidden className="absolute inset-0 bg-[#0d7fbd] [clip-path:polygon(0_0,100%_0,100%_78%)]" />
        <span aria-hidden className="absolute right-3 top-1 font-display text-7xl font-extrabold tabular-nums text-white/25">{p.n}</span>
        <img src={p.img} alt="" loading="lazy" className="absolute inset-x-0 bottom-0 h-[92%] w-full object-cover object-top transition duration-500 group-hover:scale-[1.03]" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/80 to-transparent px-4 pb-3.5 pt-14 text-white">
          <div className="text-xs text-white/70">{p.name}</div>
          <div className="font-display text-2xl font-extrabold uppercase leading-none">{p.last}</div>
        </div>
      </div>
    </>
  )
  return onOpen ? (
    <button onClick={onOpen} className="group block w-full text-left" aria-label={`Ficha de ${p.name} ${p.last}`}>{body}</button>
  ) : (
    <div className="group">{body}</div>
  )
}

function Squad({ list }: { list: Player[] }) {
  const [sel, setSel] = useState<Player | null>(null)
  const groups = [...new Set(list.map((p) => p.pos))]
  const year = (p: Player) => Number(p.born?.split('/').pop() ?? 0)
  useEffect(() => {
    if (!sel) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setSel(null)
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [sel])
  return (
    <>
      {groups.map((g) => (
        <Section key={g} title={g.replace(/^Mediocampista$/, 'Mediocampistas')} tone="light">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {list.filter((p) => p.pos === g).map((p) => (
              <PlayerCard key={p.slug} p={p} onOpen={() => setSel(p)} />
            ))}
          </div>
        </Section>
      ))}
      {sel && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={() => setSel(null)}>
          <div role="dialog" aria-modal="true" aria-label={`${sel.name} ${sel.last}`} className="grid max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-md bg-ink sm:grid-cols-2" onClick={(e) => e.stopPropagation()}>
            <div className="relative min-h-72 overflow-hidden bg-[#0d7fbd]">
              <span aria-hidden className="absolute left-4 top-0 font-display text-[10rem] font-extrabold leading-none text-white/20">{sel.n}</span>
              <img src={sel.img} alt="" className="absolute inset-0 h-full w-full object-cover object-top" />
            </div>
            <div className="p-6">
              <div className="flex justify-between gap-3">
                <div>
                  <div className="text-sm text-white/60">{sel.name}</div>
                  <div className="font-display text-4xl font-extrabold uppercase leading-none">{sel.last}</div>
                </div>
                <button autoFocus onClick={() => setSel(null)} aria-label="Cerrar" className="h-9 w-9 rounded-md bg-white/10 hover:bg-white/20">✕</button>
              </div>
              {sel.pj && (
                <dl className="mt-6 grid grid-cols-3 gap-3">
                  {([['Partidos', sel.pj], ['Goles', sel.g], ['Asistencias', sel.as]] as const).map(([l, v]) => (
                    <div key={l}>
                      <dd className="font-display text-4xl font-extrabold tabular-nums text-celeste">{v ?? '0'}</dd>
                      <dt className="text-xs text-white/60">{l}</dt>
                    </div>
                  ))}
                </dl>
              )}
              <dl className="mt-6 space-y-2 text-sm">
                {([['Dorsal', sel.n], ['Puesto', sel.pos], ['Nacionalidad', sel.nat], ['Nacimiento', year(sel) > 1970 && year(sel) < 2013 ? sel.born : undefined], ['Altura', sel.h ? `${sel.h} m` : undefined], ['Llegó de', sel.from && !sel.from.startsWith('Más ') ? sel.from : undefined]] as const)
                  .filter(([, v]) => v)
                  .map(([l, v]) => (
                    <div key={l} className="flex justify-between gap-4 border-b border-white/10 pb-2">
                      <dt className="text-white/60">{l}</dt>
                      <dd className="text-right font-semibold">{v}</dd>
                    </div>
                  ))}
              </dl>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function Fixture() {
  const upcoming = W.fixture.flatMap((f) => f.rows.filter((g) => g.res === '-:-' && /\d{2}\/\d{2}\/\d{4}/.test(g.date)).map((g) => ({ ...g, league: f.league })))
  return (
    <>
      {upcoming.length > 0 && (
        <div className="bg-[#eef4f8] px-4 pt-8 text-ink">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-ink/10 sm:px-6">
            <p className="text-sm">
              <b>{upcoming.length} partidos por jugar.</b> Sumalos a tu calendario (Google, Apple, Outlook).
            </p>
            <button onClick={() => downloadIcs(fixtureIcs(upcoming))} className="rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-black">
              Agregar al calendario
            </button>
          </div>
        </div>
      )}
      {[...W.fixture].reverse().map((f) => (
        <Section key={f.league} title={f.league} tone="light">
          <div className="divide-y divide-ink/10">
            {f.rows.map((g, i) => {
              const local = g.where === 'Local'
              const vel = /velez/i.test(g.rival) && g.res === '-:-'
              const [a, b] = g.res.split(':')
              return (
                <div key={i} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-3.5 sm:grid-cols-[160px_1fr_auto_1fr]">
                  <div className="col-span-3 text-xs opacity-65 sm:col-span-1">{g.date}{g.res === '-:-' && g.date === 'a definir' ? '' : ` · ${g.time}`}</div>
                  <Team name={local ? 'Belgrano' : g.rival} logo={local ? '/escudo.png' : g.logo} right />
                  <div className="min-w-20 rounded bg-ink px-3 py-1.5 text-center font-display text-xl font-bold tabular-nums text-white">
                    {vel ? '2 – 2' : g.res === '-:-' ? 'vs' : `${a} – ${b}`}
                  </div>
                  <Team name={local ? g.rival : 'Belgrano'} logo={local ? g.logo : '/escudo.png'} />
                </div>
              )
            })}
          </div>
        </Section>
      ))}
      <p className="bg-[#eef4f8] px-4 pb-14 text-center text-xs text-ink/60">Según el fixture publicado por el club. Los partidos con “vs” no tienen el resultado cargado en su página.</p>
    </>
  )
}
const Team = ({ name, logo, right }: { name: string; logo: string; right?: boolean }) => (
  <div className={`flex items-center gap-3 ${right ? 'justify-end text-right' : ''}`}>
    {!right && <img src={logo} alt="" loading="lazy" className="h-8 w-8 object-contain" />}
    <span className={`font-display text-lg font-bold leading-tight sm:text-xl ${name === 'Belgrano' ? 'text-marca' : ''}`}>{name}</span>
    {right && <img src={logo} alt="" loading="lazy" className="h-8 w-8 object-contain" />}
  </div>
)

export function Football({ tab }: { tab: string }) {
  const heads: Record<string, [string, string]> = {
    masculino: ['Primera masculina', 'Campeón del Apertura 2026 de la Liga Profesional.'],
    femenino: ['Las Piratas', 'Campeonas de Primera en 2025. Pioneras del fútbol femenino en el interior.'],
    fixture: ['Fixture', 'Copa Argentina, Clausura y playoffs 2026.'],
    formativas: ['Formativas', 'Reserva y juveniles, en AFA y en la Liga Cordobesa.'],
    escuelas: ['Escuelas', 'Desde los 5 años, con inscripción abierta todo el año.'],
  }
  const t = heads[tab] ? tab : 'masculino'
  return (
    <>
      <PageHead title={heads[t][0]} lead={heads[t][1]} tabs={FUT} current={`#/futbol/${t}`} />
      {t === 'masculino' && <Squad list={W.masculino} />}
      {t === 'femenino' && <Squad list={W.femenino} />}
      {t === 'fixture' && <Fixture />}
      {t === 'formativas' && Object.values(YOUTH).map((y, i) => (
        <Section key={y.t} title={y.t} tone={i % 2 ? 'dark' : 'light'}>
          <p className="mb-6 max-w-xl text-sm leading-relaxed opacity-75">{y.d}</p>
          <PeopleList people={y.staff} />
        </Section>
      ))}
      {t === 'escuelas' && (
        <Section title="Sedes" tone="light">
          <p className="mb-6 max-w-xl text-sm leading-relaxed opacity-75">Para consultar por la sede más cercana, escribí a <a className="underline" href="mailto:escuelasfutbol@belgrano.com.ar">escuelasfutbol@belgrano.com.ar</a>.</p>
          <Chips list={W.sedes.filter((s) => s.area.includes('Escuelas Oficiales')).map((s) => s.name)} />
          <h3 className="mb-3 mt-12 font-display text-2xl font-bold uppercase">Fútbol recreativo, +18</h3>
          <Chips list={W.sedes.filter((s) => s.area.includes('Fútbol Recreativo')).map((s) => s.name)} />
        </Section>
      )}
    </>
  )
}
const PeopleList = ({ people }: { people: [string, string][] }) => (
  <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
    {people.map(([n, r]) => (
      <li key={n + r} className="flex items-baseline justify-between gap-3 border-b border-current/10 py-2.5">
        <span className="font-display text-xl font-bold leading-tight">{n}</span>
        {r && <span className="shrink-0 text-right text-xs opacity-65">{r}</span>}
      </li>
    ))}
  </ul>
)
const Chips = ({ list }: { list: string[] }) => (
  <ul className="flex flex-wrap gap-2">
    {list.map((n, i) => (
      <li key={n + i} className="rounded-md bg-white px-3 py-2 text-sm text-ink ring-1 ring-ink/10">{n}</li>
    ))}
  </ul>
)

/* ================================================================== el club */
const CLUB: [string, string][] = [['Historia', '#/club/historia'], ['Autoridades', '#/club/autoridades'], ['Instalaciones', '#/club/instalaciones'], ['Comunidad', '#/club/comunidad'], ['Contacto', '#/club/contacto']]

export function Club({ tab }: { tab: string }) {
  const heads: Record<string, [string, string]> = {
    historia: ['Historia', 'De un grupo de pibes de Alberdi a campeón del fútbol argentino.'],
    autoridades: ['Autoridades', 'Comisión Directiva electa para el período 2024–2027.'],
    instalaciones: ['Instalaciones', 'El Gigante, los predios, La Casona y la tienda.'],
    comunidad: ['Comunidad', 'Un club de puertas abiertas al barrio y a la ciudad.'],
    contacto: ['Contacto', 'Cada área, con su correo.'],
  }
  const t = heads[tab] ? tab : 'historia'
  return (
    <>
      <PageHead title={heads[t][0]} lead={heads[t][1]} tabs={CLUB} current={`#/club/${t}`} />
      {t === 'historia' && (
        <Section tone="light">
          <ol className="relative">
            {TIMELINE.map((e, i) => (
              <li key={e.y} className={`grid gap-2 border-t border-ink/15 py-8 sm:grid-cols-[220px_1fr] ${i === TIMELINE.length - 1 ? 'border-b' : ''}`}>
                <div className={`font-display text-7xl font-extrabold leading-none tabular-nums ${e.y === '2026' ? 'text-marca' : ''}`}>{e.y}{e.y === '2026' && <span className="align-super text-3xl"> ★</span>}</div>
                <div>
                  <h2 className="font-display text-3xl font-bold uppercase leading-none">{e.t}</h2>
                  <p className="mt-2 max-w-xl leading-relaxed opacity-80">{e.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </Section>
      )}
      {t === 'autoridades' && BOARD.map((b, i) => (
        <Section key={b.group} title={b.group} tone={i % 2 ? 'dark' : 'light'}>
          <PeopleList people={b.people} />
        </Section>
      ))}
      {t === 'instalaciones' && PLACES.map((p, i) => (
        <Section key={p.id} tone={i % 2 ? 'dark' : 'light'} id={p.id}>
          <div className="grid gap-8 md:grid-cols-[1.1fr_1fr]">
            <div>
              <div className="text-sm font-semibold opacity-65">{p.kind}</div>
              <h2 className="mt-1 font-display text-4xl font-extrabold uppercase leading-none sm:text-5xl">{p.name}</h2>
              <p className="mt-4 max-w-md leading-relaxed opacity-80">{p.text}</p>
              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
                <Ext href={p.map} className="underline decoration-marca decoration-2 underline-offset-4">{p.addr}</Ext>
                {p.links.map((l) => <Ext key={l.h} href={l.h} className="underline decoration-marca decoration-2 underline-offset-4">{l.l}</Ext>)}
              </div>
            </div>
            <ul className="grid content-start gap-x-6 sm:grid-cols-2">
              {p.items.map((x) => <li key={x} className="border-b border-current/15 py-2.5 text-sm">{x}</li>)}
            </ul>
          </div>
        </Section>
      ))}
      {t === 'comunidad' && (
        <Section tone="light">
          <div className="grid gap-10 md:grid-cols-3">
            {COMMUNITY.map((c) => (
              <div key={c.t}>
                <h2 className="font-display text-3xl font-bold uppercase leading-none">{c.t}</h2>
                <p className="mt-3 leading-relaxed opacity-80">{c.d}</p>
                <Ext href={c.h} className="mt-3 inline-block text-sm font-semibold underline decoration-marca decoration-2 underline-offset-4">{c.l}</Ext>
              </div>
            ))}
          </div>
        </Section>
      )}
      {t === 'contacto' && (
        <>
          <Section tone="light">
            <ul className="grid gap-x-10 sm:grid-cols-2">
              {AREAS.map(([n, m]) => (
                <li key={m} className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-ink/15 py-3">
                  <span className="font-display text-xl font-bold">{n}</span>
                  <a href={`mailto:${m}`} className="text-sm underline decoration-marca underline-offset-4">{m}</a>
                </li>
              ))}
            </ul>
          </Section>
          <Section title="Documentos">
            <div className="flex flex-wrap gap-3">{DOCS.map((d) => <Cta key={d.h} href={d.h} tone="ghost">{d.l}</Cta>)}</div>
          </Section>
        </>
      )}
    </>
  )
}

/* ================================================================== polideportivo */
export function Sports() {
  return (
    <>
      <PageHead title="Polideportivo" lead="Catorce disciplinas en el Salvador Martínez y el Multiespacio." />
      <Section tone="light">
        <div className="grid gap-x-10 md:grid-cols-2">
          {SPORTS.map((s) => (
            <div key={s.n} className="flex items-start justify-between gap-4 border-b border-ink/15 py-5">
              <div>
                <h2 className="font-display text-3xl font-bold uppercase leading-none">{s.n}</h2>
                <p className="mt-1.5 text-sm opacity-75">{s.who}. {s.when}</p>
              </div>
              {s.wa && <Ext href={`https://wa.me/54${s.wa}`} className="shrink-0 rounded-md bg-marca px-3 py-2 text-xs font-semibold text-white hover:bg-marca-2">Consultar</Ext>}
            </div>
          ))}
        </div>
      </Section>
    </>
  )
}

/* ================================================================== socios */
const SOC: [string, string][] = [['Cuotas y beneficios', '#/socios'], ['Experiencias', '#/socios/experiencias'], ['Filiales y peñas', '#/socios/filiales'], ['Panel', '#/socios/panel']]

export function Members({ tab }: { tab: string }) {
  const heads: Record<string, [string, string]> = {
    '': ['Socios', 'Más socios, más pertenencia. Rumbo a los 100.000.'],
    experiencias: ['Experiencias', 'Sorteos y turnos para socios y socias al día.'],
    filiales: ['Filiales y peñas', 'La celeste no tiene límites.'],
    panel: ['Panel de socios', 'Lo que se resuelve online en socios.belgrano.com.ar.'],
  }
  const t = heads[tab] ? tab : ''
  const f = W.sedes.filter((s) => s.area.includes('Filiales y Peñas'))
  return (
    <>
      <PageHead title={heads[t][0]} lead={heads[t][1]} tabs={SOC} current={t ? `#/socios/${t}` : '#/socios'} />
      {t === '' && (
        <>
          <Section title="Cuota social" tone="light">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="text-xs">
                  <tr className="border-b-2 border-ink">
                    <th className="py-2 font-semibold">Categoría</th>
                    <th className="py-2 text-right font-semibold">Con débito</th>
                    <th className="py-2 text-right font-semibold">Sin débito</th>
                  </tr>
                </thead>
                <tbody>
                  {CUOTAS.map((c) => (
                    <tr key={c.id} className="border-b border-ink/15">
                      <th scope="row" className="py-3"><span className="font-display text-xl font-bold sm:text-2xl">{c.label}</span> <span className="block text-xs font-normal opacity-65 sm:inline">{c.detail}</span></th>
                      <td className="py-3 text-right font-display text-xl font-bold tabular-nums text-marca sm:text-2xl">{formatARS(c.debito)}</td>
                      <td className="py-3 text-right font-display text-xl tabular-nums opacity-70">{formatARS(c.sinDebito)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="mt-5 max-w-2xl space-y-1 text-sm opacity-75">{CUOTA_NOTES.map((n) => <li key={n}>{n}</li>)}</ul>
            <div className="mt-7 flex flex-wrap gap-3"><Cta href={SOURCES.alta}>Asociarme</Cta><Cta href="#/estadio" tone="dark">Comparar con el abono</Cta></div>
          </Section>
          <CuotaPay />
          <Section title="Beneficios">
            <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
              {BENEFITS.map((b) => (
                <div key={b.title} className="border-t border-white/20 pt-3">
                  <h3 className="font-display text-2xl font-bold leading-none">{b.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/70">{b.detail}</p>
                </div>
              ))}
            </div>
          </Section>
        </>
      )}
      {t === 'experiencias' && (
        <>
          <Section tone="light">
            <div className="grid gap-x-10 md:grid-cols-2">
              {EXPERIENCES.map((x) => (
                <div key={x.t} className="border-b border-ink/15 py-6">
                  <h2 className="font-display text-3xl font-bold uppercase leading-none">{x.t}</h2>
                  <p className="mt-2 max-w-md text-sm leading-relaxed opacity-80">{x.d}</p>
                </div>
              ))}
            </div>
            <div className="mt-8"><Cta href="https://socios.belgrano.com.ar/socios/experiencias">Inscribirme en el panel</Cta></div>
          </Section>
          <Section title="Eventos">
            <div className="grid gap-8 md:grid-cols-2">
              {EVENTS.map((x) => (
                <div key={x.t}>
                  <h3 className="font-display text-3xl font-bold leading-none">{x.t}</h3>
                  <div className="mt-1 text-sm text-celeste-2">{x.when}</div>
                  <p className="mt-2 text-sm text-white/70">{x.d}</p>
                </div>
              ))}
            </div>
          </Section>
        </>
      )}
      {t === 'filiales' && (
        <>
          <Section title="Descuentos en la cuota" tone="light">
            <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {FILIAL_DISCOUNTS.map(([l, v]) => (
                <div key={l}><dd className="font-display text-6xl font-extrabold tabular-nums text-marca">{v}</dd><dt className="text-sm opacity-75">{l}</dt></div>
              ))}
            </dl>
            <p className="mt-6 max-w-xl text-sm opacity-75">Una peña se arma con dos personas y una filial con veinticinco. Donde no hay ninguna, podés ser Socio Embajador. Consultas: <a className="underline" href="mailto:filiales@belgrano.com.ar">filiales@belgrano.com.ar</a>.</p>
          </Section>
          {(['Córdoba', 'Argentina', 'Exterior', 'Más recientes'] as const).map((z) => {
            const l = f.filter((s) => (z === 'Más recientes' ? s.area.length === 1 : s.area.includes(z)))
            if (!l.length) return null
            return (
              <Section key={z} title={`${z} (${l.length})`} tone={z === 'Argentina' ? 'dark' : 'light'}>
                <Chips list={l.map((s) => s.name)} />
              </Section>
            )
          })}
        </>
      )}
      {t === 'panel' && (
        <Section tone="light">
          <ul className="grid gap-x-10 sm:grid-cols-2">{PANEL_FEATURES.map((x) => <li key={x} className="border-b border-ink/15 py-3 font-display text-xl font-bold">{x}</li>)}</ul>
          <div className="mt-8 flex flex-wrap gap-3"><Cta href={SOURCES.panel}>Ir al panel</Cta><Cta href={SOURCES.alta} tone="dark">Asociarme</Cta></div>
          <p className="mt-6 text-sm opacity-75">{CONTACT.sede}. {CONTACT.hours}. {CONTACT.phone}</p>
        </Section>
      )}
    </>
  )
}

export function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-32">
      <h1 className="font-display text-5xl font-extrabold uppercase">Fuera de juego</h1>
      <p className="mt-3 text-white/70">Esa página no existe. Volvé al <a href="#/" className="underline">inicio</a> o buscala en <Ext href={OFFICIAL} className="underline">belgrano.com.ar</Ext>.</p>
    </div>
  )
}
