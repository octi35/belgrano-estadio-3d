/**
 * Datos oficiales del club, tal como están publicados en belgrano.com.ar y socios.belgrano.com.ar
 * (relevados el 25/11/2026). Si el club actualiza valores, este es el único archivo a tocar.
 */
export type Category = 'mayor' | 'jubilado' | 'cadeteMayor' | 'cadeteMenor'
export type PriceByCategory = Record<Category, number>

export const CATEGORIES: Category[] = ['mayor', 'jubilado', 'cadeteMayor', 'cadeteMenor']
export const CATEGORY_LABEL: Record<Category, string> = {
  mayor: 'Mayor',
  jubilado: 'Jubilado/a',
  cadeteMayor: 'Cadete Mayor',
  cadeteMenor: 'Cadete Menor',
}

const cat = (mayor: number, jubilado: number, cadeteMayor: number, cadeteMenor: number): PriceByCategory => ({ mayor, jubilado, cadeteMayor, cadeteMenor })
const unico = (n: number) => cat(n, n, n, n)

export const SOURCES = {
  cuota: 'https://belgrano.com.ar/2026/11/18/actualizacioncategoriasycuotas/',
  abonos: 'https://belgrano.com.ar/2026/06/11/abonosclausura2026/',
  celeste: 'https://belgrano.com.ar/2025/11/21/plateaceleste2026/',
  ubicaciones: 'https://belgrano.com.ar/ubicaciones-estadio/',
  socios: 'https://belgrano.com.ar/socios/',
  panel: 'https://socios.belgrano.com.ar/',
  alta: 'https://socios.belgrano.com.ar/nuevo-socio/',
}

/* ------------------------------------------------------------------ abonos */
export interface Abono {
  prices: PriceByCategory
  /** integrante adicional de Grupo Familiar (valores publicados) */
  family?: Partial<PriceByCategory>
  /** precio para empresas (Platea Celeste) */
  empresa?: number
  /** 'semestral' = fase regular del Clausura 2026 · 'anual' = Apertura + Clausura 2026 (sin playoffs) */
  kind: 'semestral' | 'anual'
}

export const ABONOS: Record<string, Abono> = {
  popular: { kind: 'semestral', prices: cat(167000, 117000, 117000, 83500) },
  preferencial: { kind: 'semestral', prices: cat(192000, 134500, 134500, 96000), family: { mayor: 96000, cadeteMayor: 67500, cadeteMenor: 48000 } },
  cuellaralta: { kind: 'semestral', prices: cat(210000, 147000, 147000, 105000), family: { mayor: 105000, cadeteMayor: 73500, cadeteMenor: 52500 } },
  heredia: { kind: 'semestral', prices: cat(285000, 200000, 200000, 142500), family: { mayor: 143000, cadeteMayor: 100000, cadeteMenor: 71500 } },
  cuellarbaja: { kind: 'semestral', prices: cat(368000, 258000, 258000, 184000) },
  celestelateral: { kind: 'anual', prices: unico(900000), empresa: 1100000 },
  celestecentral: { kind: 'anual', prices: unico(1200000), empresa: 1400000 },
  superceleste: { kind: 'anual', prices: unico(1600000), empresa: 1800000 },
}

export const ABONO_INFO = {
  season: 'Abono Clausura 2026',
  note: 'Último valor publicado por el club. Los abonos 2027 todavía no fueron anunciados.',
  priorities: [
    { p: 'Prioridad 1', when: '16/06 – 06/07', who: 'Contrataron abono en la campaña anterior y renuevan la misma tribuna' },
    { p: 'Prioridad 2', when: '06/07 – 10/07', who: 'Contrataron abono en la campaña anterior y cambian de tribuna' },
    { p: 'Prioridad 3', when: '10/07 – 16/07', who: 'Sin abono anterior, con antigüedad previa al 01/06/2026' },
    { p: 'Prioridad 4', when: 'desde 16/07', who: 'Cualquier hincha que desee asociarse, hasta agotar' },
  ],
  family: 'Grupo Familiar: el titular paga el valor Mayor y cada integrante adicional, el 50% de su categoría en la misma ubicación. Solo en Platea Heredia, Preferencial y Cuellar Alta.',
}

export interface Payment {
  id: string
  label: string
  where: string
  surcharge: number
  installments: number
}
const pay = (id: string, label: string, where: string, surcharge: number, installments: number): Payment => ({ id, label, where, surcharge, installments })

export const PAYMENTS_SEMESTRAL: Payment[] = [
  pay('1p', 'Tarjeta en 1 pago', 'sede y web', 0, 1),
  pay('naranjaz', 'Naranja Plan Z', 'solo en sede', 0, 1),
  pay('naranja4', 'Naranja 4 cuotas', 'solo en sede', 0.05, 4),
  pay('macro6', 'Banco Macro hasta 6 cuotas', 'sede y web', 0.1, 6),
  pay('go4', 'Go Cuotas hasta 4', 'sede y web', 0.1, 4),
  pay('visa5', 'Visa / Mastercard hasta 5', 'solo en sede', 0.1, 5),
  pay('deb4', 'Débito automático 4 cuotas', 'solo en sede', 0.1, 4),
  pay('efe3', 'Efectivo 3 cuotas', 'solo en sede', 0.15, 3),
]
export const PAYMENTS_ANUAL: Payment[] = [
  pay('macro6', 'Banco Macro crédito, 6 sin interés', 'sede o teléfono', 0, 6),
  pay('efe1', 'Efectivo en 1 pago (10% off)', 'sede', -0.1, 1),
  pay('efe3', 'Efectivo 3 cuotas', 'sede', 0, 3),
  pay('naranjaz', 'Naranja Plan Z', 'sede', 0, 1),
  pay('go4', 'Go Cuotas hasta 4', 'sede', 0.1, 4),
  pay('visa3', 'Visa / Mastercard 3 cuotas', 'sede', 0.15, 3),
  pay('visa6', 'Visa / Mastercard 6 cuotas', 'sede', 0.25, 6),
]
export const PAYMENTS_MATCH: Payment[] = [pay('1p', 'Panel de socios, 1 pago', 'web', 0, 1)]

/* ------------------------------------------------------------------ activación por partido */
export interface Match {
  id: string
  rival: string
  rivalShort: string
  date: string
  time: string
  competition: string
  /** valores de activación publicados; un sector ausente no tuvo activaciones ese día */
  activation: Record<string, PriceByCategory>
}

const PREF = cat(36000, 25500, 25500, 18000)
const ALTA = cat(37000, 26000, 26000, 18500)
const BAJA = cat(70000, 49000, 49000, 35000)
const HER = cat(53000, 37500, 37500, 26500)
const HER_AGO = cat(53000, 37000, 37000, 26500)
const LAT = unico(85000)

/** Partidos de local del Clausura 2026 con activación publicada (del más reciente al más viejo). */
export const MATCHES: Match[] = [
  {
    id: 'barracas', rival: 'Barracas Central', rivalShort: 'BARRACAS', date: 'Dom 1 Nov', time: '18:30', competition: 'Clausura 2026 · Fecha 15',
    activation: {
      preferencial: cat(53000, 37000, 37000, 26500), cuellaralta: cat(54000, 38000, 38000, 27000), cuellarbaja: cat(87000, 61000, 61000, 43500),
      heredia: cat(70000, 49000, 49000, 35000), celestelateral: unico(100000),
    },
  },
  { id: 'edrc', rival: 'Estudiantes RC', rivalShort: 'ESTUDIANTES RC', date: 'Dom 20 Sep', time: '19:15', competition: 'Clausura 2026 · Fecha 10', activation: { preferencial: PREF, cuellaralta: ALTA, cuellarbaja: BAJA, heredia: HER, celestelateral: LAT } },
  { id: 'huracan', rival: 'Huracán', rivalShort: 'HURACÁN', date: 'Vie 4 Sep', time: '19:00', competition: 'Clausura 2026 · Fecha 8', activation: { preferencial: PREF, cuellaralta: ALTA, cuellarbaja: BAJA, heredia: HER, celestelateral: LAT } },
  { id: 'dyj', rival: 'Defensa y Justicia', rivalShort: 'DEFENSA', date: 'Dom 23 Ago', time: '17:00', competition: 'Clausura 2026 · Fecha 6', activation: { preferencial: PREF, cuellaralta: ALTA, heredia: HER_AGO, celestelateral: LAT } },
  { id: 'indriv', rival: 'Independiente Rivadavia', rivalShort: 'IND. RIVADAVIA', date: 'Sáb 15 Ago', time: '19:00', competition: 'Clausura 2026 · Fecha 5', activation: { preferencial: PREF, cuellaralta: ALTA, heredia: HER_AGO, celestelateral: LAT } },
  { id: 'argentinos', rival: 'Argentinos Juniors', rivalShort: 'ARGENTINOS', date: 'Sáb 1 Ago', time: '18:00', competition: 'Clausura 2026 · Fecha 3', activation: { preferencial: PREF, cuellaralta: ALTA, celestelateral: LAT } },
  { id: 'central', rival: 'Rosario Central', rivalShort: 'CENTRAL', date: 'Jue 23 Jul', time: '19:30', competition: 'Clausura 2026 · Fecha 1', activation: { preferencial: PREF, cuellaralta: ALTA, celestelateral: LAT } },
]
/** Partidos de local de la fase regular del Clausura 2026 cubiertos por el abono (River se jugó en el Kempes). */
export const HOME_MATCHES = 8

/** Valor de activación de un sector: promedio y rango de lo publicado en el semestre. */
export function activationStats(sectorId: string, c: Category) {
  const v = MATCHES.map((m) => m.activation[sectorId]?.[c]).filter((x): x is number => x !== undefined)
  if (!v.length) return null
  return { avg: v.reduce((a, b) => a + b, 0) / v.length, min: Math.min(...v), max: Math.max(...v), count: v.length }
}

/* ------------------------------------------------------------------ cuota social (desde diciembre 2026) */
export interface Cuota {
  id: string
  label: string
  detail: string
  debito: number
  sinDebito: number
  people: number
}
export const CUOTAS: Cuota[] = [
  { id: 'mayor', label: 'Mayor', detail: 'A partir de los 18 años', debito: 25500, sinDebito: 30000, people: 1 },
  { id: 'adolescente', label: 'Adolescente', detail: 'De 13 a 17 años', debito: 17900, sinDebito: 21000, people: 1 },
  { id: 'infantil', label: 'Infantil', detail: 'De 0 a 12 años', debito: 12800, sinDebito: 15000, people: 1 },
  { id: 'gf2', label: 'Grupo Familiar 2', detail: '2 personas', debito: 38300, sinDebito: 45000, people: 2 },
  { id: 'gf3', label: 'Grupo Familiar 3', detail: '3 personas', debito: 44700, sinDebito: 52500, people: 3 },
  { id: 'gf4', label: 'Grupo Familiar 4', detail: '4 personas', debito: 51000, sinDebito: 60000, people: 4 },
  { id: 'gf5', label: 'Grupo Familiar 5+', detail: '5 personas o más', debito: 57400, sinDebito: 67500, people: 5 },
]
/** Cuota individual que corresponde a cada categoría de abono (equivalencia orientativa por edad). */
export const CUOTA_OF: Record<Category, string> = { mayor: 'mayor', jubilado: 'mayor', cadeteMayor: 'adolescente', cadeteMenor: 'infantil' }

export const CUOTA_NOTES = [
  '15% de descuento por débito automático (tarjeta de crédito o CBU), ya incluido en la columna “con débito”.',
  '25% extra por 12 meses adhiriendo por primera vez una Visa de Banco Macro (reintegro del banco, tope $12.000 por mes).',
  'Filiales y Peñas, Jubilados y Personas con Discapacidad tienen beneficios propios, no acumulables entre sí.',
  'Desde 2027 la cuota se actualiza cada trimestre según IPC.',
]

export const BENEFITS: { title: string; detail: string }[] = [
  { title: 'Abonos exclusivos', detail: 'Exclusividad para acceder al abono de Liga Profesional.' },
  { title: 'Activación por partido', detail: 'Exclusividad para activar el carnet en partidos de local.' },
  { title: 'Prioridad en Copas', detail: 'Prioridad en la compra de entradas de partidos de Copa.' },
  { title: '20% en la tienda', detail: 'República de Alberdi, todos los martes.' },
  { title: '20% en La Casona', detail: 'El restaurante del club, todos los días.' },
  { title: 'Club La Voz gratis', detail: 'Descuentos en combustibles, supermercados y más.' },
  { title: 'Mosca Gold gratis', detail: '2x1 y descuentos en gastronomía y entretenimiento.' },
  { title: 'Predio Social y Familiar', detail: 'Acceso gratuito: pileta, asadores y cumpleaños.' },
  { title: 'Experiencias Belgrano', detail: 'Visitas a entrenamientos, Vivo el Gigante y sorteos mensuales.' },
  { title: 'Educación', detail: 'Descuentos en Teclab, UNIR y otras instituciones.' },
  { title: '30% en Chammas', detail: 'Descuento en sus locales.' },
  { title: 'Voz y voto', detail: 'Ser protagonista del crecimiento de Belgrano.' },
]

export const CONTACT = {
  sede: 'Arturo Orgaz 510, Alberdi, Córdoba',
  hours: 'Lun a vie 9 a 18 hs · Sáb 9:30 a 13:30 hs',
  phone: '0810 345 1322',
  whatsapp: '351 326 0698',
  whatsappUrl: 'https://wa.me/543513260698',
  mail: 'socios@belgrano.com.ar',
}

export const ENTRY_REQUIREMENTS = 'Al partido se ingresa con la cuota del mes al día, DNI y carnet físico (intransferible).'

/* ------------------------------------------------------------------ tabla comparativa */
export type Cell = boolean | string
export const COMPARE_COLUMNS = ['Hincha', 'Socio/a', 'Socio/a con abono', 'Platea Celeste'] as const
export const COMPARE_ROWS: { label: string; cells: [Cell, Cell, Cell, Cell] }[] = [
  { label: 'Cuota social', cells: ['No', 'desde $12.800/mes', 'desde $12.800/mes', 'Precio socio o empresa'] },
  { label: 'Lugar en todos los partidos de local', cells: [false, false, 'Fase regular del torneo', 'Apertura y Clausura'] },
  { label: 'Activación por partido', cells: [false, 'Con cupo, desde 48 hs antes', 'No la necesita', 'No la necesita'] },
  { label: 'Butaca numerada propia', cells: [false, 'Solo Celeste Lateral', false, true] },
  { label: 'Prioridad para renovar ubicación', cells: [false, 'Prioridad 3', 'Prioridad 1 y 2', 'Misma butaca'] },
  { label: 'Descuento Grupo Familiar', cells: [false, 'En la cuota', 'Cuota + 50% adicional en 3 tribunas', 'En la cuota'] },
  { label: 'Prioridad en entradas de Copa', cells: [false, true, true, true] },
  { label: 'Tienda, La Casona, Club La Voz y Mosca', cells: [false, true, true, true] },
  { label: 'Predio Social y Experiencias', cells: [false, true, true, true] },
  { label: 'Compra en partidos habilitados para hinchas', cells: ['Con registro previo', true, true, true] },
]
