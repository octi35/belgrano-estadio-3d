import { create } from 'zustand'
import { SECTOR_BY_ID, SECTORS } from '../data/stadium'
import { MATCHES } from '../data/fixture'
import type { Category } from '../data/club'
import { MAX_PEOPLE, eventKey, occupancy, paymentOf, priceLines, productName, type Mode, type Order, type Person } from '../data/pricing'

export * from '../data/pricing'
export type Ambience = 'noche' | 'dia'
/** Punto de vista de la vista general del estadio */
export type View = 'tv' | 'tribuna' | 'cancha' | 'aerea'
export type Phase = 'overview' | 'stand' | 'seat' | 'checkout' | 'ticket'

/* ---------- store ---------- */
interface State {
  mode: Mode
  matchId: string
  compareOpen: boolean
  crowd: boolean
  street: string | null
  streetHover: string | null
  phase: Phase
  sectorId: string | null
  hovered: string | null
  hoverPos: { x: number; y: number } | null
  hoveredSeat: number | null
  people: Person[]
  family: boolean
  viewSeat: number | null
  payment: string
  order: Order | null
  nextId: number
  ambience: Ambience
  view: View
  setView: (v: View) => void

  setAmbience: (a: Ambience) => void
  setMode: (m: Mode) => void
  setMatch: (id: string) => void
  setCompareOpen: (v: boolean) => void
  setCrowd: (v: boolean) => void
  setStreet: (n: string | null) => void
  setStreetHover: (n: string | null) => void
  setHover: (id: string | null, pos?: { x: number; y: number } | null) => void
  setHoveredSeat: (i: number | null) => void
  focusSector: (id: string) => void
  backToOverview: () => void
  toggleSeat: (i: number) => void
  addPerson: (c?: Category) => void
  removePerson: (id: number) => void
  setCategory: (id: number, c: Category) => void
  setFamily: (v: boolean) => void
  enterSeatView: (seat: number | null) => void
  exitSeatView: () => void
  goCheckout: () => void
  setPayment: (p: string) => void
  pay: (buyer: string) => void
  reset: () => void
}

export const useTicketStore = create<State>((set, get) => ({
  mode: 'partido',
  matchId: MATCHES[0].id,
  compareOpen: false,
  crowd: true,
  street: null,
  streetHover: null,
  phase: 'overview',
  view: 'tv',
  setView: (view) => set({ view, street: null }),
  sectorId: null,
  hovered: null,
  hoverPos: null,
  hoveredSeat: null,
  people: [],
  family: false,
  viewSeat: null,
  payment: '1p',
  order: null,
  nextId: 1,
  ambience: 'noche',

  setAmbience: (ambience) => set({ ambience }),

  setMode: (mode) => {
    const st = get()
    const sector = st.sectorId && mode !== 'socio' ? SECTOR_BY_ID[st.sectorId] : null
    set({
      mode,
      compareOpen: false,
      family: false,
      viewSeat: null,
      hoveredSeat: null,
      sectorId: sector ? st.sectorId : null,
      phase: sector ? 'stand' : 'overview',
      people: sector && sector.seating !== 'numbered' ? [{ id: st.nextId, category: 'mayor' }] : [],
      nextId: st.nextId + 1,
    })
  },
  setMatch: (matchId) => set({ matchId, people: [] }),
  setCompareOpen: (compareOpen) => set({ compareOpen }),
  setCrowd: (crowd) => set({ crowd }),
  setStreet: (street) => set(street && get().phase !== 'overview' ? { street, phase: 'overview', sectorId: null, people: [], viewSeat: null, hoveredSeat: null, family: false } : { street }),
  setStreetHover: (streetHover) => set({ streetHover }),
  setHover: (hovered, pos = null) => set({ hovered, hoverPos: pos }),
  setHoveredSeat: (hoveredSeat) => set({ hoveredSeat }),

  focusSector: (id) => {
    const s = SECTOR_BY_ID[id]
    const st = get()
    const keep = st.sectorId === id
    set({
      street: null,
      sectorId: id,
      mode: st.mode === 'socio' ? 'abono' : st.mode,
      phase: 'stand',
      hovered: null,
      hoverPos: null,
      viewSeat: null,
      family: keep ? st.family : false,
      people: keep ? st.people : s.seating === 'numbered' ? [] : [{ id: st.nextId, category: 'mayor' }],
      nextId: st.nextId + 1,
    })
  },
  backToOverview: () => set({ phase: 'overview', sectorId: null, people: [], viewSeat: null, hoveredSeat: null, family: false }),

  toggleSeat: (i) => {
    const st = get()
    if (!st.sectorId) return
    const occ = occupancy(st.sectorId, eventKey(st.mode, st.matchId))
    if (occ[i]) return
    const existing = st.people.find((p) => p.seat === i)
    if (existing) {
      set({ people: st.people.filter((p) => p !== existing) })
    } else if (st.people.length < MAX_PEOPLE) {
      set({ people: [...st.people, { id: st.nextId, category: 'mayor', seat: i }], nextId: st.nextId + 1, viewSeat: st.phase === 'seat' ? i : st.viewSeat })
    }
  },
  addPerson: (category = 'mayor') => {
    const st = get()
    if (st.people.length >= MAX_PEOPLE) return
    set({ people: [...st.people, { id: st.nextId, category }], nextId: st.nextId + 1 })
  },
  removePerson: (id) => set({ people: get().people.filter((p) => p.id !== id) }),
  setCategory: (id, category) => set({ people: get().people.map((p) => (p.id === id ? { ...p, category } : p)) }),
  setFamily: (family) => set({ family }),
  enterSeatView: (seat) => set({ phase: 'seat', viewSeat: seat }),
  exitSeatView: () => set({ phase: 'stand' }),
  goCheckout: () => set({ phase: 'checkout' }),
  setPayment: (payment) => set({ payment }),

  pay: (buyer) => {
    const st = get()
    if (!st.sectorId) return
    const sector = SECTOR_BY_ID[st.sectorId]
    const lines = priceLines(sector, st.mode, st.matchId, st.people, st.family)
    const pay = paymentOf(sector, st.mode, st.payment)
    const subtotal = lines.reduce((a, l) => a + l.amount, 0)
    const surcharge = pay.surcharge
    const match = MATCHES.find((m) => m.id === st.matchId)!
    const id = 'BEL-' + Math.random().toString(36).slice(2, 8).toUpperCase()
    set({
      phase: 'ticket',
      order: {
        id,
        sector,
        mode: st.mode,
        event: st.mode === 'partido' ? `Belgrano vs ${match.rival} · ${match.date} ${match.time}` : productName(sector, st.mode),
        tickets: lines.map((l, i) => ({
          code: `${id}-${i + 1}`,
          holder: i === 0 ? buyer : `Acompañante ${i}`,
          category: l.label,
          seatLabel: l.detail,
          price: l.amount * (1 + surcharge),
        })),
        total: subtotal * (1 + surcharge),
        payment: pay.label,
        buyer,
      },
    })
  },
  reset: () => set({ phase: 'overview', sectorId: null, people: [], order: null, viewSeat: null, family: false }),
}))

export { SECTORS }
