/**
 * Información institucional. Datos tomados de belgrano.com.ar y del panel de socios (25/11/2026),
 * redactados de forma propia y resumida. Planteles, fixture, filiales y videos viven en web.json
 * (se actualiza con scripts/relevar.py). Las noticias se piden en vivo al sitio del club.
 */
export const OFFICIAL = 'https://belgrano.com.ar'

export const NEXT_EVENT = {
  kicker: 'Próxima final',
  title: 'Trofeo de Campeones 2026',
  detail: 'Sábado 19 de diciembre · Estadio Mario Alberto Kempes',
  note: 'Contra el campeón del Clausura.',
  date: '2026-12-19T00:00:00-03:00',
}

export const NUMBERS = [
  { n: '1905', l: 'Fundación, en Alberdi' },
  { n: '+80.000', l: 'socios y socias activos' },
  { n: '38.500', l: 'lugares en el Gigante' },
  { n: '+2.000', l: 'deportistas con la celeste' },
]

/* ------------------------------------------------------------------ historia */
export const TIMELINE: { y: string; t: string; d: string }[] = [
  { y: '1905', t: 'Nace en Alberdi', d: 'Un grupo de adolescentes del barrio, con los hermanos Lascano y Arturo Orgaz entre ellos, funda el club el 19 de marzo. El nombre lo propone Eleodoro Orgaz en la víspera del Día de la Bandera.' },
  { y: '1913', t: 'Primer campeón cordobés', d: 'Se crea la Federación Cordobesa y Belgrano, uno de sus fundadores, gana el primer torneo. Cierra el amateurismo como máximo ganador, con nueve títulos.' },
  { y: '1921', t: 'Dellavalle, campeón de América', d: 'Miguel Dellavalle es el primer cordobés en jugar en la Selección y gana el Sudamericano.' },
  { y: '1929', t: 'Se inaugura el Gigante', d: 'El 17 de marzo abre el estadio de Alberdi, el primero de la provincia con tribunas de cemento.' },
  { y: '1968', t: 'Al fútbol grande', d: 'Es el primer club de Córdoba en disputar el Campeonato Nacional de AFA, y el mejor ubicado del interior en su debut.' },
  { y: '1986', t: 'Campeón del Regional', d: 'Entre 106 equipos de 23 provincias, logra el primer título de AFA para un club cordobés, con Villagra, Villarreal y Martelotto.' },
  { y: '2011', t: 'La Pirateada del Siglo', d: 'Asciende en la Promoción ante River: 2-0 en Alberdi y 1-1 en el Monumental.' },
  { y: '2012', t: 'Las Piratas, pioneras', d: 'Primer campeón del fútbol femenino de la Liga Cordobesa. Empieza un camino de 26 títulos oficiales.' },
  { y: '2022', t: 'Campeón de punta a punta', d: 'Vuelve a la Liga Profesional después de liderar las 37 fechas, con Pablo Vegetti como goleador.' },
  { y: '2025', t: 'Campeonas de Primera', d: 'El femenino gana la Primera División y el Trofeo de Campeonas, y clasifica a la Libertadores 2026.' },
  { y: '2026', t: 'Campeón argentino', d: 'Gana el Apertura: el primer título de Primera División de AFA del fútbol cordobés. La estrella ya está sobre el escudo.' },
]

/* ------------------------------------------------------------------ autoridades 2024–2027 */
export const BOARD: { group: string; people: [string, string][] }[] = [
  { group: 'Mesa directiva', people: [
    ['Luis Fabián Artime', 'Presidente'], ['Antonio Mariano', 'Vicepresidente 1°'], ['Alejandro Moyano', 'Vicepresidente 2°'], ['Marcelo Filemón Carranza', 'Vicepresidente 3°'],
    ['Claudio Marcelo Giomi', 'Secretario'], ['Mariano Martín Méndez', 'Prosecretario'], ['Lucas Gastón Bustos', 'Tesorero'], ['Nicolás Álvarez Quiñones', 'Protesorero'],
  ] },
  { group: 'Vocales', people: [
    ['Damián Juárez', 'Titular'], ['Miriam Aparicio', 'Titular'], ['Gerardo Jürgens', 'Titular'], ['Leonardo Aratano', 'Titular'], ['Gastón Rodríguez', 'Titular'], ['Romina Leiva', 'Titular'],
    ['Juan Carlos Banegas', 'Titular'], ['Pablo Matías Leiva', 'Titular'], ['Agustín Alberto Medrano', 'Suplente'], ['María Pía Carranza', 'Suplente'], ['Guillermo Pérez Aguilar', 'Suplente'],
  ] },
  { group: 'Comisión Fiscalizadora', people: [['Paula Andrea Vallve', ''], ['Gonzalo Frontera', ''], ['Lucina Galar', ''], ['Carlos Manuel Sabino', ''], ['Melisa Celeste Arce Sammartino', '']] },
  { group: 'Tribunal de Conducta', people: [['Andrés Fernando Caminos', ''], ['Gustavo Ispani', ''], ['Darío Roque Suárez', ''], ['Jorge Escalera', ''], ['Guillermo Jorge Fragueiro', '']] },
]

/* ------------------------------------------------------------------ instalaciones */
export const PLACES: { id: string; name: string; kind: string; addr: string; map: string; text: string; items: string[]; links: { l: string; h: string }[] }[] = [
  {
    id: 'estadio', name: 'Estadio Julio César Villagra', kind: 'El Gigante de Alberdi', addr: 'Arturo Orgaz 510, Alberdi', map: 'https://maps.app.goo.gl/WAHLYbhYLBpFHyRN9',
    text: 'Inaugurado el 17 de marzo de 1929 sobre terrenos comprados en 1914. Es el estadio de club más grande de Córdoba.',
    items: ['38.500 espectadores', 'Popular Pirata (norte)', 'Plateas Heredia y Celeste (oeste)', 'Tribuna Cuellar y palcos (este)', 'Preferencial Escuti (sur)', 'WiFi en todo el estadio'],
    links: [{ l: 'Recorrerlo en 3D', h: '#/estadio' }],
  },
  {
    id: 'predio', name: 'Predio Armando Pérez', kind: 'Centro de formación', addr: 'Camino al Gateado s/n, Villa Esquiú', map: 'https://maps.app.goo.gl/kCH5BFb3FMrVCcWF7',
    text: 'Veintinueve hectáreas donde entrenan el plantel profesional y las juveniles.',
    items: ['11 canchas de césped natural', '1 cancha sintética', '8 vestuarios', '2 gimnasios', 'Sala de hidroterapia', 'Salas de prensa y videoanálisis'], links: [],
  },
  {
    id: 'social', name: 'Predio Social', kind: 'Familia y recreación', addr: 'Av. Ricardo Rojas 10.500', map: 'https://maps.app.goo.gl/tBfxPxxQ3MMkEgM47',
    text: 'Abierto todo el año para la comunidad pirata, con pileta en verano.',
    items: ['24 asadores', '3 canchas de fútbol 7', 'Pileta y escuela de verano', 'Fútbol tenis, vóley y bochas', 'Juegos infantiles', 'Estacionamiento gratis'],
    links: [{ l: 'WhatsApp', h: 'https://wa.me/543543697057' }],
  },
  {
    id: 'casona', name: 'La Casona', kind: 'Restaurante oficial', addr: 'Arturo Orgaz 501, esq. Humberto Primo', map: 'https://maps.app.goo.gl/qgGGXdWjPdmBJgRDA',
    text: 'Bodegón con mística pirata frente al estadio. Socios y socias tienen 20% de descuento.',
    items: ['Lun a vie 9 a 18 hs', 'Sáb 9 a 13 hs', 'Menú diario', 'Reservas de 9 a 12 hs'], links: [{ l: 'Reservar', h: 'https://wa.me/543515636049' }],
  },
  {
    id: 'tienda', name: 'República de Alberdi', kind: 'Tienda oficial', addr: 'Arturo Orgaz 500', map: 'https://maps.app.goo.gl/dj48x8k5HAJyEsg48',
    text: 'Toda la indumentaria del club. Los martes, 20% para socios y socias en el local.',
    items: ['Lun a vie 9 a 17:50 hs', 'Sáb 9:30 a 13:30 hs', 'Tienda online'], links: [{ l: 'Tienda online', h: 'https://www.republicadealberdi.com.ar/' }],
  },
  {
    id: 'residencia', name: 'Residencia Deportiva', kind: 'Juveniles', addr: 'Av. Valparaíso 5013, barrio Inaudi', map: 'https://www.google.com/maps/search/?api=1&query=Av.+Valpara%C3%ADso+5013+C%C3%B3rdoba',
    text: 'Casa de más de cincuenta juveniles de todo el país y del exterior.', items: [], links: [],
  },
]

export const AREAS: [string, string][] = [
  ['Institucional', 'institucional@belgrano.com.ar'], ['Socios', 'socios@belgrano.com.ar'], ['Prensa', 'prensa@belgrano.com.ar'], ['Comercial y Marketing', 'comercial@belgrano.com.ar'],
  ['Polideportivo', 'polideportivo@belgrano.com.ar'], ['Juveniles', 'juveniles@belgrano.com.ar'], ['Captación', 'captacion@belgrano.com.ar'], ['Escuelas de fútbol', 'escuelasfutbol@belgrano.com.ar'],
  ['Filiales', 'filiales@belgrano.com.ar'], ['Cultura', 'cultura@belgrano.com.ar'], ['Géneros, Inclusión y DDHH', 'generos@belgrano.com.ar'], ['Predio Social', 'prediosocial@belgrano.com.ar'],
  ['Tienda', 'tienda@belgrano.com.ar'], ['Infraestructura', 'infraestructura@belgrano.com.ar'], ['Seguridad', 'seguridad@belgrano.com.ar'], ['Recursos Humanos', 'rrhh@belgrano.com.ar'], ['Administración', 'administracion@belgrano.com.ar'],
]

export const COMMUNITY = [
  { t: 'Belgrano Cultura', d: 'Museo, programa de identidad y una agenda anual de actividades abiertas al barrio.', h: 'mailto:cultura@belgrano.com.ar', l: 'Escribir a Cultura' },
  { t: 'Belgrano Social', d: 'Programas solidarios, educativos y recreativos con organizaciones de toda la ciudad.', h: 'mailto:institucional@belgrano.com.ar', l: 'Sumarse' },
  { t: 'Géneros, Inclusión y DDHH', d: 'Protocolo contra las violencias, políticas de accesibilidad y trabajo por la memoria.', h: `${OFFICIAL}/wp-content/themes/ed-theme-child/assets//download/PROTOCOLO_CAB.pdf`, l: 'Protocolo (PDF)' },
]
export const DOCS = [
  { l: 'Estatuto', h: `${OFFICIAL}/wp-content/themes/ed-theme-child/assets//download/estatuto.pdf` },
  { l: 'Manual de marca', h: `${OFFICIAL}/wp-content/themes/ed-theme-child/assets//download/manual-de-marca.pdf` },
  { l: 'Licitaciones', h: `${OFFICIAL}/licitaciones/` },
  { l: 'Transparencia (panel)', h: 'https://socios.belgrano.com.ar/transparencia' },
]

/* ------------------------------------------------------------------ fútbol formativo */
export const YOUTH = {
  reserva: { t: 'Reserva masculina', d: 'Último escalón antes de Primera. Juega la Liga y la Copa Proyección de AFA.', staff: [['Norberto Fernández', 'Director técnico'], ['Cristian Badaracco', 'Ayudante de campo'], ['Dino Mazzaforte', 'Preparador físico']] as [string, string][] },
  masc: {
    t: 'Juveniles masculinos', d: 'Compiten en AFA y en la Liga Cordobesa, de Primera a Cebollitas.',
    staff: [['Julio López y Leonardo Torres', 'Coordinación general'], ['Carlos Bossio', 'Coordinador de arqueros'], ['Leandro Zulueta', 'DT 4ª AFA'], ['Juan Quiroga', 'DT 5ª AFA'], ['Daniel Mercado', 'DT 6ª AFA'], ['Franco Amaya', 'DT 7ª AFA'], ['Lucas Sosa', 'DT 8ª AFA'], ['Lucas Rico', 'DT 9ª AFA'], ['Maximiliano Barrera', 'DT 1ª Liga Cordobesa'], ['Jorge Guyón', 'Coordinador de scouting']] as [string, string][],
  },
  fem: {
    t: 'Juveniles femeninas', d: 'Unas 150 jugadoras desde los 12 años, en AFA y en la Liga Cordobesa.',
    staff: [['Antonella Internicola', 'DT Sub 19 AFA'], ['Gonzalo Biassutti', 'DT Sub 16 AFA'], ['Carlos Soria', 'DT Sub 14 AFA'], ['Celeste Guevara', 'DT Liga Cordobesa'], ['Azul Ali', 'DT Sub 15'], ['Nadia Davola', 'DT Sub 13']] as [string, string][],
  },
}

/* ------------------------------------------------------------------ polideportivo */
export const SPORTS: { n: string; when: string; who: string; wa?: string }[] = [
  { n: 'Básquet', who: 'De mosquitos a Primera', when: 'Lun a vie 17 a 23 hs', wa: '3512391373' },
  { n: 'Vóley', who: 'De pre mini a Primera y recreativo', when: 'Mar, jue y vie 18 a 23 hs', wa: '3513217699' },
  { n: 'Hockey', who: 'Menores de 5 a 17 y mamis +30', when: 'Lun, mié y vie 16:30 a 18 hs', wa: '3515937193' },
  { n: 'Handball', who: 'De 4 a 11 años y categorías 2004 a 2009', when: 'Lun a vie 17 a 22 hs', wa: '3513095052' },
  { n: 'Futsal', who: 'Cuarta y quinta división', when: 'Lun a vie 18 a 22 hs', wa: '1131728000' },
  { n: 'Gimnasia artística', who: 'Todas las edades', when: 'Lun a vie 16:30 a 20:30 hs', wa: '3517688768' },
  { n: 'Atletismo', who: 'Infancias y adultos', when: 'Lun, mié y vie 17:30 a 19:30 hs', wa: '3516284248' },
  { n: 'Patín', who: 'Inicial y competitivo', when: 'Lun, mié y jue desde las 17 hs', wa: '3516983780' },
  { n: 'Rugby social', who: 'Masculino 6 a 12, femenino +16', when: 'Mar y jue 18:30 a 21:30, sáb 10 hs', wa: '3516183055' },
  { n: 'Ajedrez', who: 'Todas las edades', when: 'Sáb 10 hs', wa: '3515203260' },
  { n: 'Esports', who: 'FIFA, PES, LoL, F1 y CS', when: 'esports@belgrano.com.ar' },
  { n: 'Fútbol de ciegos', who: 'Los Pioneros, federado', when: 'Sin inscripción abierta' },
  { n: 'Natación', who: 'Federado', when: 'Sin inscripción abierta' },
  { n: 'Pádel', who: 'Federado', when: 'Sin inscripción abierta' },
]

/* ------------------------------------------------------------------ socios */
export const EXPERIENCES: { t: string; d: string }[] = [
  { t: 'Vivo el Gigante', d: 'Recepción en La Casona, salida por el túnel, calentamiento detrás del arco y lugar en la tribuna. Para socios sin ubicación.' },
  { t: 'Infancias escoltas', d: 'Salir a la cancha de la mano del plantel en los partidos de local.' },
  { t: 'Paseo Pirata', d: 'Recorrido guiado desde Paseo de la Reforma y Colón, por La Rioja y Hualfin, hasta vestuarios y campo de juego.' },
  { t: 'Visita al entrenamiento', d: 'Una mañana en Villa Esquiú con el plantel profesional.' },
  { t: 'Paseo Villa Esquiú', d: 'Recorrido por el predio Armando Pérez y su historia.' },
  { t: 'Tu cumple en el Predio', d: 'Treinta cumpleaños por mes, hasta 35 invitados, con quinchos.' },
  { t: 'Fotos de casamiento y 15', d: 'Sesión en el campo de juego del Gigante, con turno.' },
]
export const EVENTS: { t: string; when: string; d: string }[] = [
  { t: 'Maratón Belgrano Campeón 10K', when: 'Dom 6 de diciembre de 2026, 8 hs', d: 'Séptima edición, con largada en el Villagra.' },
  { t: 'Libro “Las 68 horas del Campeón”', when: 'Hasta el 30 de noviembre de 2026', d: 'Sesenta páginas de archivo fotográfico de la final y los festejos.' },
]
export const FILIAL_DISCOUNTS: [string, string][] = [['Peña (2 a 24 socios)', '10%'], ['Filial a menos de 100 km', '15%'], ['Filial de 101 a 300 km', '20%'], ['Filial a más de 300 km', '30%']]
export const PANEL_FEATURES = ['Activar el chip para el próximo partido', 'Contratar y renovar el abono', 'Pagar cuotas y cambiar la tarjeta del débito', 'Grupo familiar', 'Inscribirte a experiencias y eventos', 'Credencial Club La Voz', 'Memoria, balance y mercado de pases']

/* ------------------------------------------------------------------ calles y accesos */
export interface StreetInfo {
  name: string
  side: string
  sectors: string[]
  points: string[]
}
/** Qué hay sobre cada calle. El club no publica un plano de puertas: el acceso sugerido surge de qué tribuna da a cada calle. */
export const STREET_INFO: Record<string, StreetInfo> = {
  'Doctor Arturo Orgaz': { name: 'Arturo Orgaz', side: 'Lado oeste', sectors: ['heredia', 'celestelateral', 'celestecentral', 'superceleste'], points: ['Sede Social y boleterías, Orgaz 510', 'Tienda República de Alberdi, Orgaz 500', 'La Casona, esquina Humberto Primo'] },
  Hualfin: { name: 'Hualfin', side: 'Lado este', sectors: ['cuellaralta', 'cuellarbaja', 'palcos'], points: ['Explanada Cuellar y acceso a palcos', 'Tienda Hualfin', 'Playón y Polideportivo Salvador Martínez', 'Sector accesible, en la baja de Cuellar'] },
  'La Rioja': { name: 'La Rioja', side: 'Lado sur', sectors: ['preferencial'], points: ['Portal del escudo, esquina Orgaz', 'Fachada BELGRANO', 'Microestadio Atienza'] },
  'La Tablada': { name: 'La Tablada', side: 'Lado norte', sectors: ['popular'], points: ['Ingreso a la Popular Pirata', 'Explanada norte'] },
  'Humberto Primo': { name: 'Humberto Primo', side: 'Llega desde el oeste y el este', sectors: [], points: ['Desemboca en Orgaz, frente a Heredia', 'Del otro lado, llega a Hualfin'] },
}
export const SECTOR_STREET: Record<string, string> = {
  heredia: 'Doctor Arturo Orgaz', celestelateral: 'Doctor Arturo Orgaz', celestecentral: 'Doctor Arturo Orgaz', superceleste: 'Doctor Arturo Orgaz',
  cuellaralta: 'Hualfin', cuellarbaja: 'Hualfin', palcos: 'Hualfin', preferencial: 'La Rioja', popular: 'La Tablada',
}
export const MAPS_URL = 'https://www.google.com/maps/dir/?api=1&destination=-31.4035027,-64.2063021'

/** Sponsors oficiales, en el orden en que los muestra belgrano.com.ar (relevado el 26/11/2026). */
export const SPONSORS_OFICIALES: { name: string; logo: string; href: string }[] = [
  { name: 'Macro', logo: 'https://belgrano.com.ar/wp-content/uploads/2024/04/macro.png.webp', href: 'https://macro.com.ar/belgrano' },
  { name: 'Sanos', logo: 'https://belgrano.com.ar/wp-content/uploads/2026/04/sanos-1.png.webp', href: '' },
  { name: 'Umbro', logo: 'https://belgrano.com.ar/wp-content/uploads/2026/04/umbro.png.webp', href: '' },
  { name: 'Nexo', logo: 'https://belgrano.com.ar/wp-content/uploads/2026/04/nexo-1.png.webp', href: '' },
  { name: 'RUS', logo: 'https://belgrano.com.ar/wp-content/uploads/2026/04/rus.png.webp', href: '' },
  { name: 'Sedile', logo: 'https://belgrano.com.ar/wp-content/uploads/2026/04/sedile.png.webp', href: '' },
  { name: 'Cabify', logo: 'https://belgrano.com.ar/wp-content/uploads/2026/04/cabify.png.webp', href: '' },
  { name: 'Tadicor', logo: 'https://belgrano.com.ar/wp-content/uploads/2026/04/tadicor.png.webp', href: '' },
  { name: 'GO Assistance', logo: 'https://belgrano.com.ar/wp-content/uploads/2026/11/go.png.webp', href: 'https://www.goassistance.com/ar/' },
  { name: 'Quilmes', logo: 'https://belgrano.com.ar/wp-content/uploads/2026/04/quilmes.png.webp', href: '' },
  { name: 'Gatorade', logo: 'https://belgrano.com.ar/wp-content/uploads/2026/04/gatorade.png.webp', href: '' },
  { name: 'Cadena 3', logo: 'https://belgrano.com.ar/wp-content/uploads/2026/04/cadena-3.png.webp', href: '' },
  { name: 'Tersuave', logo: 'https://belgrano.com.ar/wp-content/uploads/2026/04/tersuave.png.webp', href: '' },
  { name: 'La Voz', logo: 'https://belgrano.com.ar/wp-content/uploads/2026/04/la-voz.png.webp', href: '' },
  { name: 'Pepsi', logo: 'https://belgrano.com.ar/wp-content/uploads/2026/04/pepsi.png.webp', href: '' },
  { name: '7 Sentidos', logo: 'https://belgrano.com.ar/wp-content/uploads/2026/04/7-sentidos.png.webp', href: '' },
  { name: 'Grupo Quijada', logo: 'https://belgrano.com.ar/wp-content/uploads/2026/04/grupo-quijada.png.webp', href: '' },
  { name: 'Eco', logo: 'https://belgrano.com.ar/wp-content/uploads/2026/04/eco.png.webp', href: '' },
  { name: 'Across', logo: 'https://belgrano.com.ar/wp-content/uploads/2026/04/across.png.webp', href: '' },
]
