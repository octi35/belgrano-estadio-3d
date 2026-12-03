import { useEffect, useState, type ReactNode } from 'react'
import { CONTACT, SOURCES } from '../data/club'
import { OFFICIAL, SPONSORS_OFICIALES } from '../data/info'
import { useNews, fmtDate, type NewsItem } from './news'
import { useRoute } from './router'
import { Newsletter } from './account'

export const NAV: { l: string; h: string; k: string; sub?: [string, string][] }[] = [
  { l: 'Fútbol', h: '#/futbol', k: 'futbol', sub: [['Plantel masculino', '#/futbol/masculino'], ['Plantel femenino', '#/futbol/femenino'], ['Fixture', '#/futbol/fixture'], ['Formativas', '#/futbol/formativas'], ['Escuelas', '#/futbol/escuelas']] },
  { l: 'El Club', h: '#/club', k: 'club', sub: [['Historia', '#/club/historia'], ['Autoridades', '#/club/autoridades'], ['Instalaciones', '#/club/instalaciones'], ['Comunidad', '#/club/comunidad'], ['Contacto', '#/club/contacto']] },
  { l: 'Polideportivo', h: '#/polideportivo', k: 'polideportivo' },
  { l: 'Socios', h: '#/socios', k: 'socios', sub: [['Cuotas y beneficios', '#/socios'], ['Entradas y abonos', '#/estadio'], ['Experiencias', '#/socios/experiencias'], ['Filiales y peñas', '#/socios/filiales']] },
  { l: 'Noticias', h: '#/noticias', k: 'noticias' },
]

export function Ext({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  const internal = href.startsWith('#')
  return (
    <a href={href} className={className} {...(internal || href.startsWith('mailto:') || href.startsWith('tel:') ? {} : { target: '_blank', rel: 'noreferrer' })}>
      {children}
    </a>
  )
}

export function Cta({ href, children, tone = 'celeste' }: { href: string; children: ReactNode; tone?: 'celeste' | 'ghost' | 'dark' }) {
  const t = {
    celeste: 'bg-marca text-white hover:bg-marca-2',
    ghost: 'text-white ring-1 ring-white/30 hover:bg-white/10',
    dark: 'bg-ink text-white hover:bg-black',
  }[tone]
  return (
    <Ext href={href} className={`inline-flex items-center justify-center rounded-md px-5 py-3 text-sm font-semibold transition ${t}`}>
      {children}
    </Ext>
  )
}

/* ------------------------------------------------ encabezado */
export function Header({ solid }: { solid: boolean }) {
  const route = useRoute()
  const [open, setOpen] = useState(false)
  const key = route.join('/')
  useEffect(() => setOpen(false), [key])
  return (
    <header className={`sticky top-0 z-30 transition-colors duration-300 ${solid || open ? 'bg-ink/95 shadow-[0_1px_0_rgba(255,255,255,.08)] backdrop-blur' : 'bg-gradient-to-b from-ink/80 to-transparent'}`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <a href="#/" className="flex shrink-0 items-center gap-3" aria-label="Inicio">
          <img src="/escudo.png" alt="" width={44} height={44} className="h-11 w-11" />
          <span className="font-display text-lg font-bold uppercase leading-none tracking-wide">
            Club Atlético
            <br />
            Belgrano
          </span>
        </a>
        <nav className="ml-auto hidden items-center lg:flex" aria-label="Principal">
          {NAV.map((n) => (
            <div key={n.k} className="group relative">
              <a href={n.h} aria-current={route[0] === n.k ? 'page' : undefined} className={`block px-3.5 py-5 text-sm font-semibold transition hover:text-celeste ${route[0] === n.k ? 'text-celeste' : 'text-white/85'}`}>
                {n.l}
              </a>
              {n.sub && (
                <div className="invisible absolute left-0 top-full min-w-52 translate-y-1 rounded-md bg-ink/98 p-1.5 opacity-0 shadow-2xl ring-1 ring-white/10 transition group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                  {n.sub.map(([l, h]) => (
                    <a key={h} href={h} className="block rounded px-3 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white">
                      {l}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
          <Ext href="https://www.republicadealberdi.com.ar/" className="px-3.5 py-5 text-sm font-semibold text-white/85 hover:text-celeste">
            Tienda
          </Ext>
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-3">
          <a href="#/mi-cuenta" aria-label="Mi cuenta" title="Mi cuenta" className={`grid h-10 w-10 place-items-center rounded-md ring-1 transition hover:bg-white/10 ${route[0] === 'mi-cuenta' ? 'ring-celeste text-celeste' : 'ring-white/20'}`}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" strokeLinecap="round" /></svg>
          </a>
          <a href="#/estadio" className="rounded-md bg-marca px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-marca-2">
            Entradas
          </a>
          <button className="grid h-10 w-10 place-items-center rounded-md ring-1 ring-white/20 lg:hidden" aria-expanded={open} aria-label="Menú" onClick={() => setOpen(!open)}>
            <span className="text-xl leading-none">{open ? '✕' : '☰'}</span>
          </button>
        </div>
      </div>
      {open && (
        <nav className="max-h-[75vh] overflow-y-auto border-t border-white/10 px-4 pb-5 lg:hidden" aria-label="Principal, celular">
          {NAV.map((n) => (
            <div key={n.k} className="border-b border-white/10 py-3">
              <a href={n.h} className="font-display text-2xl font-bold uppercase">
                {n.l}
              </a>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                {n.sub?.map(([l, h]) => (
                  <a key={h} href={h} className="py-1 text-sm text-white/65">
                    {l}
                  </a>
                ))}
              </div>
            </div>
          ))}
          <Ext href={SOURCES.panel} className="mt-4 block text-sm text-celeste-2">
            Panel de socios
          </Ext>
        </nav>
      )}
    </header>
  )
}

/* ------------------------------------------------ portada de página interior */
export function PageHead({ title, lead, tabs, current }: { title: string; lead?: string; tabs?: [string, string][]; current?: string }) {
  return (
    <div className="relative overflow-hidden bg-ink">
      {/* diagonal de la bandera */}
      <div aria-hidden className="absolute inset-0 hidden bg-marca [clip-path:polygon(62%_0,100%_0,100%_100%,88%_100%)] sm:block" />
      <div className="relative mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-10 sm:px-6 sm:py-12">
        <div>
        <h1 className="font-display text-5xl font-extrabold uppercase leading-[0.9] tracking-tight sm:text-7xl">{title}</h1>
        {lead && <p className="mt-4 max-w-xl text-base leading-relaxed text-white/75">{lead}</p>}
        </div>
        <img aria-hidden src="/escudo.png" alt="" className="hidden h-40 w-40 shrink-0 drop-shadow-[0_8px_24px_rgba(0,0,0,.35)] sm:block lg:h-48 lg:w-48" />
      </div>
      {tabs && (
        <div className="relative border-t border-white/10 bg-ink/80">
          <div className="scroll-thin mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6">
            {tabs.map(([l, h]) => (
              <a key={h} href={h} aria-current={current === h ? 'page' : undefined} className={`whitespace-nowrap border-b-2 px-3 py-3.5 text-sm font-semibold ${current === h ? 'border-celeste text-white' : 'border-transparent text-white/60 hover:text-white'}`}>
                {l}
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function Section({ title, more, children, tone = 'dark', id }: { title?: string; more?: [string, string]; children: ReactNode; tone?: 'dark' | 'light' | 'celeste'; id?: string }) {
  const t = { dark: 'bg-[#070b13] text-white', light: 'bg-[#eef4f8] text-ink', celeste: 'bg-marca text-white' }[tone]
  return (
    <section id={id} className={t}>
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
        {title && (
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2 className="font-display text-4xl font-extrabold uppercase leading-none tracking-tight sm:text-5xl">{title}</h2>
            {more && (
              <Ext href={more[1]} className={`shrink-0 text-sm font-semibold underline decoration-2 underline-offset-4 ${tone === 'light' ? 'decoration-marca' : 'decoration-celeste'}`}>
                {more[0]}
              </Ext>
            )}
          </div>
        )}
        {children}
      </div>
    </section>
  )
}

/* ------------------------------------------------ noticias */
export function NewsCard({ n, big }: { n: NewsItem; big?: boolean }) {
  return (
    <a href={`#/noticias/${n.id}`} className={`group block ${big ? 'sm:col-span-2 sm:row-span-2' : ''}`}>
      <div className={`relative overflow-hidden rounded-md bg-navy ${big ? 'aspect-[4/3] sm:aspect-auto sm:h-full sm:min-h-[420px]' : 'aspect-video'}`}>
        {n.img && <img src={n.img} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />}
        {big && <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />}
        {big && (
          <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-7">
            <div className="text-xs font-semibold text-celeste">{n.cat}</div>
            <h3 className="mt-1 font-display text-3xl font-bold leading-[1.02] sm:text-4xl">{n.title}</h3>
            <div className="mt-2 text-xs text-white/65">{fmtDate(n.date)}</div>
          </div>
        )}
      </div>
      {!big && (
        <div className="pt-3">
          <div className="text-xs font-semibold text-marca-2">{n.cat}</div>
          <h3 className="mt-0.5 font-display text-xl font-bold leading-tight group-hover:underline">{n.title}</h3>
          <div className="mt-1 text-xs opacity-60">{fmtDate(n.date)}</div>
        </div>
      )}
    </a>
  )
}

export function NewsGrid({ count, page = 1, search = '', cat = 0, feature = false, onPages }: { count: number; page?: number; search?: string; cat?: number; feature?: boolean; onPages?: (n: number) => void }) {
  const r = useNews(count, page, search, cat)
  const pages = r.state === 'ok' ? r.data.pages : 0
  useEffect(() => {
    if (pages && onPages) onPages(pages)
  }, [pages, onPages])
  if (r.state === 'error')
    return (
      <p className="rounded-md bg-white/5 p-6 text-sm">
        No pudimos traer las noticias. Probá de nuevo en un rato o leelas en{' '}
        <Ext href={`${OFFICIAL}/noticias/`} className="underline">
          belgrano.com.ar
        </Ext>
        .
      </p>
    )
  if (r.state === 'loading')
    return (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
        {Array.from({ length: Math.min(count, 4) }, (_, i) => (
          <div key={i} className="aspect-video animate-pulse rounded-md bg-current opacity-10" />
        ))}
      </div>
    )
  if (!r.data.items.length) return <p className="text-sm opacity-70">No hay noticias que coincidan con la búsqueda.</p>
  return (
    <div className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
      {r.data.items.map((n, i) => (
        <NewsCard key={n.id} n={n} big={feature && i === 0} />
      ))}
    </div>
  )
}

/* ------------------------------------------------ pie */
export function Footer() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-4">
            <img src="/escudo.png" alt="Escudo del Club Atlético Belgrano" width={72} height={72} />
            <div className="font-display text-2xl font-bold uppercase leading-none">
              Club Atlético
              <br />
              Belgrano
            </div>
          </div>
          <p className="mt-4 text-sm text-white/60">
            {CONTACT.sede}
            <br />
            {CONTACT.hours}
          </p>
        </div>
        <div className="text-sm">
          <div className="mb-2 font-display text-lg font-bold uppercase">Atención</div>
          <ul className="space-y-1.5 text-white/75">
            <li><a href={`tel:${CONTACT.phone.replace(/ /g, '')}`} className="hover:text-white">{CONTACT.phone}</a></li>
            <li><Ext href={CONTACT.whatsappUrl} className="hover:text-white">WhatsApp {CONTACT.whatsapp}</Ext></li>
            <li><a href={`mailto:${CONTACT.mail}`} className="hover:text-white">{CONTACT.mail}</a></li>
            <li><Ext href={SOURCES.panel} className="hover:text-white">Panel de socios</Ext></li>
          </ul>
        </div>
        <div className="text-sm">
          <div className="mb-2 font-display text-lg font-bold uppercase">Noticias por email</div>
          <p className="mb-2 text-white/60">Fixture, venta de entradas y novedades para socios.</p>
          <Newsletter />
          <div className="mb-2 mt-6 font-display text-lg font-bold uppercase">Redes</div>
          <ul className="space-y-1.5 text-white/75">
            {[['Instagram', 'https://www.instagram.com/clubatleticobelgrano/'], ['X', 'https://x.com/Belgrano'], ['YouTube', 'https://www.youtube.com/channel/UCiDuKICUFaGH8RLPH81PcgA'], ['TikTok', 'https://www.tiktok.com/@clubatleticobelgrano'], ['Facebook', 'https://web.facebook.com/ClubBelgranoCordoba/']].map(([l, h]) => (
              <li key={l}><Ext href={h} className="hover:text-white">{l}</Ext></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-4 text-center font-display text-sm font-bold uppercase tracking-[0.2em] text-white/50">Sponsors oficiales</div>
          <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-5">
            {SPONSORS_OFICIALES.map((s) => (
              <li key={s.name}>
                <Ext href={s.href || OFFICIAL} className="block opacity-70 transition hover:opacity-100">
                  <img src={s.logo} alt={s.name} loading="lazy" className="h-8 w-auto max-w-[110px] object-contain" referrerPolicy="no-referrer" />
                </Ext>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-4 text-center text-[11px] text-white/50">
        Propuesta de diseño, no oficial. Datos publicados por el club al 25/11/2026. Mapa © colaboradores de OpenStreetMap.
      </div>
    </footer>
  )
}
