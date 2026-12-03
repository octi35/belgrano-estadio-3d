import { useCallback, useEffect, useRef, useState } from 'react'
import { Scene } from './three/Scene'
import { useTicketStore } from './store/useTicketStore'
import { Disclaimer, TopBar } from './ui/TopBar'
import { Compare } from './ui/Compare'
import { Panel } from './ui/Panel'
import { BottomPill, Checkout, HoverTooltip, StreetCard, TicketView } from './ui/Overlays'
import { Footer, Header } from './site/parts'
import { ArticlePage, Club, Football, Home, Members, News, NotFound, Sports } from './site/pages'
import { useRoute } from './site/router'
import { OrderPage } from './site/pay'
import { MyAccount, SubscriptionResult } from './site/account'

const TITLES: Record<string, string> = { estadio: 'Estadio 3D', noticias: 'Noticias', futbol: 'Fútbol', club: 'El Club', polideportivo: 'Polideportivo', socios: 'Socios', pago: 'Tu compra', 'mi-cuenta': 'Mi cuenta', suscripcion: 'Suscripción' }

export default function App() {
  const route = useRoute()
  const [page = '', tab = ''] = route
  const stadium = page === 'estadio'
  const home = page === ''
  const phase = useTicketStore((s) => s.phase)
  const [hero, setHero] = useState(true)
  const [scrolled, setScrolled] = useState(false)
  const main = useRef<HTMLDivElement>(null)
  const onHero = useCallback((v: boolean) => setHero(v), [])
  const path = route.join('/')

  useEffect(() => {
    main.current?.scrollTo(0, 0)
    setScrolled(false)
    setHero(true)
    document.title = `${TITLES[page] ? TITLES[page] + ' · ' : ''}Club Atlético Belgrano`
    // al salir del estadio se vuelve a la vista general, para que la portada siempre abra igual
    if (page !== 'estadio') useTicketStore.getState().backToOverview()
  }, [path, page])

  // la escena 3D se pausa cuando no se ve: portada fuera de pantalla o páginas de contenido
  const active = stadium || (home && hero)

  return (
    <div className="fixed inset-0 overflow-hidden bg-ink font-sans text-white">
      <div className={`absolute inset-0 ${stadium || home ? '' : 'invisible'} ${stadium ? '' : 'pointer-events-none'}`} aria-hidden={!stadium}>
        <Scene active={active} interactive={stadium} />
      </div>

      {stadium ? (
        <>
          <TopBar />
          <Panel />
          <BottomPill />
          <HoverTooltip />
          <StreetCard />
          <Disclaimer />
          <Compare />
          {phase === 'checkout' && <Checkout />}
          {phase === 'ticket' && <TicketView />}
        </>
      ) : (
        <div ref={main} className="scroll-thin absolute inset-0 overflow-y-auto" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 40)}>
          <Header solid={!home || scrolled} />
          <main>
            {home && <Home onHero={onHero} />}
            {page === 'noticias' && (tab ? <ArticlePage id={tab} /> : <News />)}
            {page === 'futbol' && <Football tab={tab} />}
            {page === 'club' && <Club tab={tab} />}
            {page === 'polideportivo' && <Sports />}
            {page === 'socios' && <Members tab={tab} />}
            {page === 'pago' && <OrderPage id={tab} />}
            {page === 'mi-cuenta' && <MyAccount tab={tab} />}
            {page === 'suscripcion' && <SubscriptionResult ok={tab === 'ok'} />}
            {!home && !TITLES[page] && <NotFound />}
          </main>
          <Footer />
        </div>
      )}
    </div>
  )
}
