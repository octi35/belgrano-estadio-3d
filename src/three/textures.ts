import * as THREE from 'three'

const FONT = '"Barlow Condensed", "Arial Narrow", sans-serif'

export function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, repeat = false) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  draw(ctx, w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping
  }
  return t
}

/** Césped con franjas de corte y líneas reglamentarias. */
export function pitchTexture(length: number, width: number, margin: number) {
  const W = length + margin * 2
  const H = width + margin * 2
  const px = 18
  return canvasTexture(W * px, H * px, (ctx, cw, ch) => {
    // corte en damero como en las fotos: 20 franjas a lo ancho (muy marcadas) x 10 a lo largo (suaves)
    const nx = 20
    const ny = 10
    const sw = (length * px) / nx
    const sh = (width * px) / ny
    ctx.fillStyle = '#3a7a25'
    ctx.fillRect(0, 0, cw, ch)
    for (let i = -2; i < nx + 2; i++) {
      for (let j = -2; j < ny + 2; j++) {
        const a = i % 2 === 0
        const b = j % 2 === 0
        ctx.fillStyle = a ? (b ? '#478b2f' : '#44872d') : b ? '#3c7d28' : '#3a7a27'
        ctx.fillRect(margin * px + i * sw, margin * px + j * sh, sw + 1, sh + 1)
      }
    }
    // desgaste y manchas suaves para que no se vea plano
    for (let i = 0; i < 260; i++) {
      const x = Math.random() * cw
      const y = Math.random() * ch
      const r = 30 + Math.random() * 130
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      const warm = Math.random() < 0.5
      g.addColorStop(0, warm ? 'rgba(190,200,90,0.06)' : 'rgba(20,60,15,0.07)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    for (let i = 0; i < 26000; i++) {
      ctx.fillStyle = Math.random() < 0.5 ? `rgba(0,30,0,${Math.random() * 0.1})` : `rgba(220,255,140,${Math.random() * 0.06})`
      ctx.fillRect(Math.random() * cw, Math.random() * ch, 2, 2)
    }
    const X = (m: number) => (margin + m) * px
    const Y = (m: number) => (margin + m) * px
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'
    ctx.lineWidth = 0.12 * px
    ctx.strokeRect(X(0), Y(0), length * px, width * px)
    ctx.beginPath()
    ctx.moveTo(X(length / 2), Y(0))
    ctx.lineTo(X(length / 2), Y(width))
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(X(length / 2), Y(width / 2), 9.15 * px, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = 'white'
    for (const cx of [length / 2, 11, length - 11]) {
      ctx.beginPath()
      ctx.arc(X(cx), Y(width / 2), 0.25 * px, 0, Math.PI * 2)
      ctx.fill()
    }
    for (const side of [0, 1]) {
      const x0 = side ? length - 16.5 : 0
      ctx.strokeRect(X(x0), Y(width / 2 - 20.16), 16.5 * px, 40.32 * px)
      const x1 = side ? length - 5.5 : 0
      ctx.strokeRect(X(x1), Y(width / 2 - 9.16), 5.5 * px, 18.32 * px)
      ctx.beginPath()
      const a = Math.acos(5.5 / 9.15)
      if (side) ctx.arc(X(length - 11), Y(width / 2), 9.15 * px, Math.PI - a, Math.PI + a)
      else ctx.arc(X(11), Y(width / 2), 9.15 * px, -a, a)
      ctx.stroke()
    }
    for (const [cx, cy, a0] of [[0, 0, 0], [length, 0, Math.PI / 2], [length, width, Math.PI], [0, width, -Math.PI / 2]]) {
      ctx.beginPath()
      ctx.arc(X(cx), Y(cy), 1 * px, a0, a0 + Math.PI / 2)
      ctx.stroke()
    }
  })
}

/** Sponsors oficiales (belgrano.com.ar, 26/11/2026): los primeros cinco son los que más se repiten en los carteles. */
export const SPONSORS = ['MACRO', 'UMBRO', 'SANOS', 'NEXO', 'GRUPO QUIJADA', 'RUS', 'CABIFY', 'QUILMES', 'GATORADE', 'PEPSI', 'TERSUAVE', 'CADENA 3', 'LA VOZ', 'SEDILE', 'TADICOR', 'GO', '7 SENTIDOS', 'ECO', 'ACROSS']

/** Carteles LED perimetrales. */
export function ledBoardTexture() {
  const ads: [string, string, string][] = [
    ['CLUB ATLÉTICO BELGRANO', '#ffffff', '#1492d0'],
    [SPONSORS[0], '#ffffff', '#111418'],
    ['EL GIGANTE DE ALBERDI', '#0b1b33', '#8fd6f2'],
    [SPONSORS[1], '#111418', '#f4f7fa'],
    [SPONSORS[2], '#ffffff', '#1c8fd0'],
    ['MÁS SOCIOS · MÁS PERTENENCIA', '#ffffff', '#0b1b33'],
    [SPONSORS[3], '#ffffff', '#c8102e'],
    ['VAMOS PIRATAS', '#0b1b33', '#f5c518'],
    ['QUILMES', '#ffffff', '#0d3c7a'],
    ['CABIFY', '#ffffff', '#7145d6'],
    [SPONSORS[4], '#ffffff', '#14181d'],
    ['PEPSI', '#ffffff', '#004b93'],
    ['GATORADE', '#111418', '#ff7a1a'],
    ['RUS · RÍO URUGUAY SEGUROS', '#ffffff', '#003c71'],
    ['TERSUAVE', '#ffffff', '#d6111c'],
    ['CADENA 3', '#ffffff', '#111418'],
  ]
  // 16 avisos de 480 px (7680 px: entra en cualquier placa de video)
  const cell = 480
  return canvasTexture(cell * ads.length, 60, (ctx, _w, h) => {
    ads.forEach(([txt, fg, bg], i) => {
      ctx.fillStyle = bg
      ctx.fillRect(i * cell, 0, cell, h)
      ctx.fillStyle = fg
      ctx.font = `800 40px ${FONT}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(txt, i * cell + cell / 2, h / 2 + 2, cell * 0.9)
    })
  }, true)
}

/** Frente de tribuna: nombre del club repetido. */
export function fasciaTexture(text: string, fg = '#ffffff', bg = '#0b1b33', accent = '#6cc5e8') {
  return canvasTexture(1400, 90, (ctx, w, h) => {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = accent
    ctx.fillRect(0, 0, w, 5)
    ctx.fillRect(0, h - 5, w, 5)
    ctx.font = `700 52px ${FONT}`
    ctx.textBaseline = 'middle'
    ctx.fillStyle = fg
    ctx.textAlign = 'center'
    ctx.fillText(text, w / 2, h / 2 + 3)
  }, true)
}

/** Franja LED entre bandejas: "CUELLAR ALTA · DESDE $…" alternado con el club. */
export function ledBandTexture(left: string, right: string) {
  return canvasTexture(1600, 80, (ctx, w, h) => {
    // franja gris oscura con sponsors entre bandejas, como la real
    ctx.fillStyle = '#25292e'
    ctx.fillRect(0, 0, w, h)
    ctx.textBaseline = 'middle'
    ctx.font = `800 46px ${FONT}`
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.fillText(left, w * 0.25, h / 2 + 2)
    ctx.fillStyle = '#8fd3f5'
    ctx.fillText(right, w * 0.75, h / 2 + 2)
    ctx.font = `700 34px ${FONT}`
    ctx.fillStyle = '#ffffff'
    for (const x of [0.05, 0.45, 0.55, 0.95]) ctx.fillText('Macro', w * x, h / 2 + 2)
    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    ctx.fillRect(w / 2 - 2, 14, 4, h - 28)
    ctx.fillRect(0, 0, w, 3)
  }, true)
}

/** Pantalla gigante: lienzo que se redibuja con placas rotativas. */
export interface ScreenInfo {
  title: string
  rival: string
  sub: string
  comp: string
}
export function createScreen() {
  const W = 1024
  const H = 512
  let paint: CanvasRenderingContext2D
  const tex = canvasTexture(W, H, (ctx) => {
    paint = ctx
  })
  const bg = (ctx: CanvasRenderingContext2D, t: number) => {
    const g = ctx.createLinearGradient(0, 0, W, H)
    g.addColorStop(0, '#0a2c52')
    g.addColorStop(1, '#04101f')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = 'rgba(60,170,225,0.12)'
    for (let i = -2; i < 8; i++) {
      const x = i * 190 + ((t * 40) % 190)
      ctx.beginPath()
      ctx.moveTo(x, H)
      ctx.lineTo(x + 260, 0)
      ctx.lineTo(x + 350, 0)
      ctx.lineTo(x + 90, H)
      ctx.fill()
    }
  }
  const text = (ctx: CanvasRenderingContext2D, s: string, y: number, size: number, color: string, x = W / 2, max = W * 0.92) => {
    ctx.fillStyle = color
    ctx.font = `800 ${size}px ${FONT}`
    ctx.fillText(s, x, y, max)
  }
  const draw = (t: number, info: ScreenInfo) => {
    const ctx = paint
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    bg(ctx, t)
    const slide = Math.floor(t / 6) % 5
    const f = (t % 6) / 6
    ctx.globalAlpha = Math.min(1, f * 8, (1 - f) * 8)
    if (slide === 0) {
      drawCrest(ctx, W / 2, H / 2 + 22, 170)
    } else if (slide === 1) {
      text(ctx, info.comp, 70, 44, '#7fd0f2')
      drawCrest(ctx, 250, 270, 120)
      text(ctx, info.rival ? 'VS' : '', 270, 90, '#ffffff')
      text(ctx, info.rival || 'ABONOS', 270, 96, '#ffffff', 760, 440)
      text(ctx, info.sub, 440, 50, '#cfe9f7')
    } else if (slide === 2) {
      // (no se muestran títulos ni resultados que no estén confirmados por el club)
      text(ctx, 'VAMOS', 250, 150, '#ffffff')
      text(ctx, 'PIRATAS', 390, 110, '#7fd0f2')
    } else if (slide === 3) {
      text(ctx, 'MÁS SOCIOS', 190, 130, '#ffffff')
      text(ctx, 'MÁS PERTENENCIA', 310, 96, '#7fd0f2')
      text(ctx, 'socios.belgrano.com.ar', 430, 54, '#f5c518')
    } else {
      text(ctx, 'EL GIGANTE', 170, 130, '#7fd0f2')
      text(ctx, 'DE ALBERDI', 300, 130, '#ffffff')
      text(ctx, 'JULIO CÉSAR VILLAGRA · DESDE 1929', 430, 44, '#cfe9f7')
    }
    ctx.globalAlpha = 1
    tex.needsUpdate = true
  }
  return { tex, draw }
}

/** Ruido fino de césped (se repite cientos de veces): rompe el color plano de cerca. */
export function grassDetail() {
  const t = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 9000; i++) {
      const v = 90 + Math.random() * 90
      ctx.fillStyle = `rgb(${v},${v},${v})`
      const x = Math.random() * w
      const y = Math.random() * h
      ctx.fillRect(x, y, 1, 2 + Math.random() * 4)
    }
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

/* ------------------------------------------------------------------ murales */

function oval(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, ink: string) {
  ctx.strokeStyle = ink
  ctx.lineWidth = ry * 0.13
  ctx.beginPath()
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `800 ${ry * 1.45}px ${FONT}`
  ctx.fillText('C A B', cx, cy + ry * 0.07, rx * 1.55)
}

/** Escudo oficial (public/escudo.png). Se precarga antes de montar la app para poder dibujarlo en las texturas. */
let crestImg: HTMLImageElement | null = null
export async function preloadAssets() {
  const img = new Image()
  img.src = '/escudo.png'
  const fonts = Promise.all([...['600', '700', '800'].map((w) => document.fonts.load(`${w} 40px "Barlow Condensed"`, 'Áé1905')), document.fonts.load('40px "UnifrakturMaguntia"', 'Los Piratas')])
  const timeout = new Promise((r) => setTimeout(r, 3000))
  await Promise.race([Promise.allSettled([img.decode().then(() => (crestImg = img)), fonts]), timeout])
}

/** Dibuja el escudo con centro (cx, cy) y radio r; `star` agrega la estrella de campeón arriba. */
export function drawCrest(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, star = true) {
  ctx.save()
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  if (crestImg) ctx.drawImage(crestImg, cx - r, cy - r, r * 2, r * 2)
  ctx.restore()
  if (star) drawStar(ctx, cx, cy - r * 1.2, r * 0.17, '#119fda')
}

export function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const q = i % 2 ? r * 0.42 : r
    ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q)
  }
  ctx.fill()
}

export function crestTexture() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    drawCrest(ctx, w / 2, h / 2, 250, false)
  })
}

/** Bandera: diagonal celeste y negra con el escudo. */
export function flagTexture() {
  return canvasTexture(384, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1a8fe0'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#07090c'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(w, h)
    ctx.lineTo(0, h)
    ctx.fill()
    drawCrest(ctx, w / 2, h * 0.54, 62, false)
    drawStar(ctx, w / 2, h * 0.16, 16, '#07090c')
  })
}

function terrace(ctx: CanvasRenderingContext2D, w: number, h: number, rows: number, base: string) {
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < rows; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(10,40,70,0.07)'
    ctx.fillRect(0, (i * h) / rows, w, h / rows)
  }
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = `rgba(30,60,80,${Math.random() * 0.06})`
    ctx.fillRect(Math.random() * w, Math.random() * h, 4 + Math.random() * 40, 3)
  }
}

/**
 * Escudo oficial convertido en "pintura" sobre la grada: lo oscuro del escudo queda en negro y lo claro
 * deja ver el color del escalón (como está pintado en la Popular). No se redibuja: se usa public/escudo.png.
 */
function paintedCrest(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, ink: string) {
  if (!crestImg) return
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  const g = c.getContext('2d')!
  g.drawImage(crestImg, 0, 0, c.width, c.height)
  const img = g.getImageData(0, 0, c.width, c.height)
  const d = img.data
  const col = new THREE.Color(ink)
  for (let i = 0; i < d.length; i += 4) {
    const lum = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255
    const a = (d[i + 3] / 255) * Math.min(1, Math.max(0, (0.62 - lum) * 3.2))
    d[i] = col.r * 255
    d[i + 1] = col.g * 255
    d[i + 2] = col.b * 255
    d[i + 3] = a * 235
  }
  g.putImageData(img, 0, 0)
  ctx.drawImage(c, cx - w / 2, cy - h / 2)
}

/** Cabeza de pirata pintada en la grada (pañuelo con calavera, parche, barba), mirando hacia `dir`. */
function pirateHead(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, dir: 1 | -1) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale((dir * w) / 200, h / 200)
  ctx.lineJoin = 'round'
  ctx.lineWidth = 7
  ctx.strokeStyle = '#0c0f14'
  const shape = (pts: [number, number][], fill: string) => {
    ctx.beginPath()
    ctx.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1]
      const [x1, y1] = pts[i]
      ctx.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2)
    }
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
    ctx.stroke()
  }
  // barba
  shape([[-40, 10], [10, 30], [55, 25], [60, 70], [30, 98], [-10, 92], [-45, 60]], '#b86a3c')
  // cara
  shape([[-50, -30], [20, -40], [62, -10], [70, 20], [40, 40], [-10, 35], [-55, 10]], '#d9a777')
  // nariz
  shape([[55, -5], [88, 12], [62, 26]], '#cf9064')
  // pañuelo y nudo con las puntas al viento
  shape([[-62, -30], [-40, -78], [20, -92], [70, -60], [72, -22], [10, -34]], '#151a21')
  shape([[-60, -40], [-98, -70], [-95, -35], [-70, -20]], '#151a21')
  shape([[-62, -30], [-100, -12], [-78, 8]], '#151a21')
  // calavera del pañuelo
  ctx.fillStyle = '#e9edf0'
  ctx.beginPath()
  ctx.ellipse(18, -62, 13, 11, 0, 0, 7)
  ctx.fill()
  ctx.fillRect(10, -54, 16, 8)
  ctx.fillStyle = '#151a21'
  ctx.fillRect(12, -66, 5, 5)
  ctx.fillRect(20, -66, 5, 5)
  // parche y ojo
  ctx.fillStyle = '#0c0f14'
  ctx.beginPath()
  ctx.ellipse(32, -12, 13, 10, 0.2, 0, 7)
  ctx.fill()
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(-40, -30)
  ctx.lineTo(60, -6)
  ctx.stroke()
  // boca con dientes
  ctx.fillStyle = '#e9edf0'
  ctx.beginPath()
  ctx.ellipse(40, 45, 20, 9, 0.1, 0, 7)
  ctx.fill()
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.restore()
}

/**
 * Popular (textura en dos mitades, ver loftProfile `split`), como en la foto del usuario desde la cancha:
 * gradas celeste claro con el escudo al centro y dos cabezas de pirata, pintados en frentes y pisadas.
 * `uAt(x)` da la u del mural para una x del estadio; `vRiser`/`vTread` dan la v de cada fila.
 */
export function popularMural(uAt: (x: number) => number, rows: number, vRiser: (row: number) => number, vTread: (row: number) => number) {
  return canvasTexture(4096, 1024, (ctx, w, H) => {
    const yOf = (v: number) => H - v * H
    ctx.fillStyle = '#a8d2ee'
    ctx.fillRect(0, 0, w, H)
    // nariz de cada escalón más clara, como se ve en la foto
    for (let r = 0; r <= rows; r++) {
      ctx.fillStyle = 'rgba(235,246,252,0.75)'
      ctx.fillRect(0, yOf(vRiser(Math.min(r, rows - 1))) - (r === rows ? 0 : 2), w, 3)
      ctx.fillStyle = 'rgba(120,170,205,0.35)'
      ctx.fillRect(0, yOf(vTread(Math.min(r, rows - 1))) - 1, w, 2)
    }
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '235,245,252' : '40,90,130'},${Math.random() * 0.07})`
      ctx.fillRect(Math.random() * w, Math.random() * H, 6 + Math.random() * 50, 3)
    }
    // tamaños en metros: la tribuna mide ~85 m de largo
    const mx = (m: number) => w * (uAt(m) - uAt(0))
    const draw = (v: (row: number) => number, text: boolean) => {
      const yb = yOf(v(1))
      const yt = yOf(v(rows - 4))
      const hh = yb - yt
      paintedCrest(ctx, w * uAt(-2.5), (yb + yt) / 2, mx(13), hh * 0.98, '#0b1d33')
      pirateHead(ctx, w * uAt(-20), (yb + yt) / 2, mx(11.5), hh, 1)
      pirateHead(ctx, w * uAt(15.7), (yb + yt) / 2, mx(11.5), hh, -1)
      // "Los Piratas Celestes de Alberdi" en gótica oscura sobre las filas de arriba (foto desde la cancha)
      const yTxt = (yOf(v(rows - 1)) + yOf(v(rows - 3))) / 2
      const size = Math.abs(yOf(v(rows - 3)) - yOf(v(rows - 1))) * (text ? 1.25 : 1.1)
      ctx.font = `${size}px "UnifrakturMaguntia", "Old English Text MT", serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#14263c'
      ctx.fillText('Los Piratas Celestes de Alberdi', w * uAt(-2.5), yTxt, mx(70))
    }
    draw(vRiser, true)
    draw(vTread, false)
  })
}

/** Letras grandes de la fachada alta de Cuellar. */
export function cuellarLettering() {
  return canvasTexture(4096, 256, (ctx, w, h) => {
    ctx.fillStyle = '#23272c'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(255,255,255,0.04)'
    for (let i = 0; i < 40; i++) ctx.fillRect(Math.random() * w, 0, 2, h)
    ctx.fillStyle = '#d9ecf8'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `700 150px ${FONT}`
    const words = ['TRIBUNA', 'TOMAS', 'RODOLFO', 'CUELLAR']
    const xs = [0.3, 0.43, 0.57, 0.72]
    words.forEach((t, i) => ctx.fillText(t.split('').join(String.fromCharCode(8202)), w * xs[i], h / 2 + 6))
  })
}

/** Siluetas del mural "Centenario de la Reforma": multitud con los brazos en alto y banderas celestes. */
function reformaCrowd(ctx: CanvasRenderingContext2D, x0: number, x1: number, yTop: number, yBase: number) {
  const W = x1 - x0
  const Hh = yBase - yTop
  // banderines celestes alrededor (se ven como triángulos desde arriba)
  for (let i = 0; i < 11; i++) {
    const x = x0 + W * (0.04 + i * 0.092)
    const tall = Hh * (0.35 + ((i * 37) % 5) * 0.08)
    ctx.fillStyle = i % 3 ? '#8cc6ee' : '#b9dcf4'
    ctx.beginPath()
    ctx.moveTo(x - W * 0.035, yBase)
    ctx.lineTo(x + W * 0.035, yBase)
    ctx.lineTo(x + W * 0.005, yBase - tall)
    ctx.closePath()
    ctx.fill()
  }
  // dos grupos que suben en diagonal: el de la izquierda más alto
  ctx.fillStyle = '#1e2d42'
  const group = (gx0: number, gx1: number, peak: number) => {
    const n = 13
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1)
      const x = gx0 + (gx1 - gx0) * f
      const top = yBase - Hh * peak * (0.45 + 0.55 * (1 - Math.abs(f - 0.35) * 1.4))
      const s = W * 0.0085
      ctx.beginPath()
      ctx.ellipse(x, top + s * 1.6, s * 0.9, s * 1.05, 0, 0, 7)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(x - s * 1.5, yBase)
      ctx.lineTo(x - s * 1.1, top + s * 3)
      ctx.lineTo(x - s * 2.6, top - s * 0.4)
      ctx.lineTo(x - s * 1.8, top - s * 0.8)
      ctx.lineTo(x - s * 0.3, top + s * 2.6)
      ctx.lineTo(x + s * 0.3, top + s * 2.6)
      ctx.lineTo(x + s * 1.8, top - s * 0.8)
      ctx.lineTo(x + s * 2.6, top - s * 0.4)
      ctx.lineTo(x + s * 1.1, top + s * 3)
      ctx.lineTo(x + s * 1.5, yBase)
      ctx.closePath()
      ctx.fill()
    }
  }
  group(x0 + W * 0.1, x0 + W * 0.55, 0.85)
  group(x0 + W * 0.58, x0 + W * 0.9, 0.55)
}

/**
 * Preferencial (textura en dos mitades, ver loftProfile `split`), como en la foto de dron de abril de 2026:
 * gradas bajas celeste claro, bandeja alta de hormigón gris claro gastado, frente del pasillo celeste con
 * "CENTENARIO DE LA REFORMA" y el mural de la multitud entre las escaleras de x = -20 y x = 8,5.
 * `uAt(x)` da la u del mural para una x del estadio; `vWalk` es la franja (v de frentes) del frente del pasillo.
 */
export function preferencialMural(
  uAt: (x: number) => number,
  rows: number,
  walkRow: number,
  vWalk: [number, number],
  vRiser: (row: number) => number,
  vTread: (row: number) => number,
) {
  return canvasTexture(4096, 1024, (ctx, w, H) => {
    const h = H / 2
    const yOf = (v: number) => H - v * H // v (0..1) a pixel del lienzo
    // ---------- frentes (arriba): v de 0,5 a 1
    const yWalkTop = yOf(vWalk[1])
    const yWalkBot = yOf(vWalk[0])
    ctx.fillStyle = '#c3d8e5'
    ctx.fillRect(0, 0, w, yWalkTop)
    ctx.fillStyle = '#b4d6ec'
    ctx.fillRect(0, yWalkBot, w, h - yWalkBot)
    for (let i = 0; i < rows; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(10,40,70,0.07)'
      ctx.fillRect(0, (i * h) / rows, w, h / rows)
    }
    // frente del pasillo celeste con la leyenda
    ctx.fillStyle = '#4fa9df'
    ctx.fillRect(0, yWalkTop, w, yWalkBot - yWalkTop)
    ctx.fillStyle = '#10324f'
    ctx.font = `700 ${Math.round((yWalkBot - yWalkTop) * 0.62)}px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('CENTENARIO DE LA REFORMA', w * uAt(-6), (yWalkTop + yWalkBot) / 2 + 2)
    const xa = w * uAt(-10)
    const xb = w * uAt(2)
    // en los frentes (lo que se ve desde la cancha) el mural se lee como una ola oscura que baja hacia Cuellar,
    // con mástiles de bandera: así aparece en la foto tomada desde la Cuellar
    {
      const x0 = Math.min(xa, xb)
      const x1 = Math.max(xa, xb)
      const yb = yOf(vRiser(walkRow + 2))
      const yt = yOf(vRiser(22))
      const peakLeft = uAt(-14) > uAt(4) // la ola es más alta del lado de Heredia
      ctx.fillStyle = '#34465f'
      ctx.beginPath()
      ctx.moveTo(x0, yb)
      const N = 40
      for (let i = 0; i <= N; i++) {
        const f = i / N
        const g = peakLeft ? 1 - f : f
        // brazos y banderas en alto: picos finos sobre la ola
        const bump = 0.22 * Math.pow(Math.abs(Math.sin(f * Math.PI * 11)), 6)
        const hgt = (0.25 + 0.75 * Math.pow(g, 0.7) + bump) * (yb - yt)
        ctx.lineTo(x0 + (x1 - x0) * f, yb - Math.min(yb - yt, hgt))
      }
      ctx.lineTo(x1, yb)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#8cc6ee'
      for (let i = 0; i < 6; i++) {
        const x = x0 + (x1 - x0) * (0.12 + i * 0.15)
        ctx.fillRect(x, yt + (yb - yt) * 0.15, 6, (yb - yt) * 0.7)
      }
    }
    // ---------- pisadas (abajo): v de 0 a 0,5, v = 0 en la primera fila
    ctx.save()
    ctx.translate(0, h)
    const yRow = (r: number) => h - (h * r) / rows
    ctx.fillStyle = '#bfd3df'
    ctx.fillRect(0, 0, w, yRow(walkRow))
    ctx.fillStyle = '#a9cfe6'
    ctx.fillRect(0, yRow(walkRow), w, h - yRow(walkRow))
    for (let i = 0; i <= rows; i++) {
      ctx.fillStyle = 'rgba(90,110,125,0.35)'
      ctx.fillRect(0, yRow(i) - 1, w, 2)
    }
    // manchas de pintura celeste vieja y suciedad en la bandeja alta
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = Math.random() < 0.5 ? `rgba(130,190,230,${Math.random() * 0.25})` : `rgba(70,80,85,${Math.random() * 0.08})`
      ctx.fillRect(Math.random() * w, Math.random() * yRow(walkRow), 10 + Math.random() * 90, 3 + Math.random() * 6)
    }
    ctx.restore()
    reformaCrowd(ctx, Math.min(xa, xb), Math.max(xa, xb), yOf(vTread(22)), yOf(vTread(walkRow + 2)))
  })
}

/** Grada celeste lisa (Heredia y Cuellar Alta). */
export function plainTerrace(rows: number) {
  return canvasTexture(2048, 512, (ctx, w, h) => terrace(ctx, w, h, rows, '#ffffff'))
}

/* ------------------------------------------------------------------ trapos y cartelería */

/** Tela celeste (con número o letra) que cuelga sobre la bandeja baja. */
export function clothTexture(text: string) {
  return canvasTexture(256, 768, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0)
    g.addColorStop(0, '#1b9bd0')
    g.addColorStop(0.35, '#35b6e6')
    g.addColorStop(0.7, '#22a3d8')
    g.addColorStop(1, '#148ac0')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,30,60'},0.06)`
      ctx.fillRect(Math.random() * w, 0, 6 + Math.random() * 22, h)
    }
    ctx.fillStyle = '#0a141d'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `800 400px ${FONT}`
    ctx.fillText(text, w / 2, h / 2 + 8)
  })
}

/** Lona negra de banco de suplentes con escudo. */
export function dugoutTexture() {
  return canvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#12161b'
    ctx.fillRect(0, 0, w, h)
    drawCrest(ctx, 190, h / 2, 92, false)
    ctx.fillStyle = '#f2f5f7'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `800 110px ${FONT}`
    ctx.fillText('BELGRANO', w * 0.6, h / 2 + 6)
  })
}

/** Portal de la ochava SO: escudo, nombre del estadio y franja negra. */
export function gateTexture() {
  return canvasTexture(1024, 860, (ctx, w, h) => {
    ctx.fillStyle = '#6cc3ee'
    ctx.fillRect(0, 0, w, h)
    drawCrest(ctx, w / 2, 350, 275, false)
    ctx.fillStyle = '#0c1a28'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `800 66px ${FONT}`
    ctx.fillText('ESTADIO JULIO CÉSAR VILLAGRA', w / 2, 690, w * 0.92)
    ctx.fillStyle = '#0d1116'
    ctx.fillRect(0, 750, w, 110)
    ctx.fillStyle = '#ffffff'
    ctx.font = `800 74px ${FONT}`
    ctx.fillText(SPONSORS[0], w / 2, 808)
  })
}

/** Fachada oeste celeste: ventanas chicas, puertas y zócalo. */
export function westWallTexture() {
  const draw = (night: boolean) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = night ? '#000' : '#8cc6ea'
    ctx.fillRect(0, 0, w, h)
    if (!night) {
      for (let i = 0; i < 260; i++) {
        ctx.fillStyle = `rgba(${i % 2 ? '255,255,255' : '40,80,110'},${Math.random() * 0.1})`
        ctx.fillRect(Math.random() * w, Math.random() * h, 4 + Math.random() * 30, 20 + Math.random() * 90)
      }
      ctx.fillStyle = '#5aa5d4'
      ctx.fillRect(0, h * 0.86, w, h * 0.14)
      ctx.fillStyle = '#b9dcf2'
      ctx.fillRect(0, 0, w, 10)
      ctx.fillRect(0, h * 0.47, w, 6)
    }
    for (let i = 0; i < 30; i++) {
      const x = 30 + i * (w / 30)
      ctx.fillStyle = night ? (i % 4 === 1 ? '#ffd59a' : '#000') : '#2b4f6c'
      ctx.fillRect(x, h * 0.2, 26, 34)
      if (i % 3) {
        ctx.fillStyle = night ? (i % 5 === 2 ? '#ffd59a' : '#000') : '#26445e'
        ctx.fillRect(x, h * 0.56, 26, 34)
      } else {
        ctx.fillStyle = night ? '#000' : '#1b5f92'
        ctx.fillRect(x - 6, h * 0.62, 44, h * 0.38)
      }
    }
  }
  return { map: canvasTexture(3072, 320, draw(false)), emissive: canvasTexture(3072, 320, draw(true)) }
}

/** Frente negro de cancha con anunciantes. */
export function blackBoard() {
  return canvasTexture(1400, 90, (ctx, w, h) => {
    ctx.fillStyle = '#14181d'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#eef2f5'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `800 50px ${FONT}`
    SPONSORS.slice(0, 4).forEach((s, i) => ctx.fillText(s, ((i + 0.5) * w) / 4, h / 2 + 3))
  }, true)
}

/** Cartel de un solo texto sobre color pleno. */
export function signTexture(w: number, h: number, bg: string, lines: { t: string; size: number; y: number; color: string }[], border?: string) {
  return canvasTexture(w, h, (ctx) => {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    if (border) {
      ctx.strokeStyle = border
      ctx.lineWidth = 14
      ctx.strokeRect(7, 7, w - 14, h - 14)
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const l of lines) {
      ctx.fillStyle = l.color
      ctx.font = `800 ${l.size}px ${FONT}`
      ctx.fillText(l.t, w / 2, l.y, w * 0.94)
    }
  })
}

/** Panel con el óvalo, para los carteles celestes de la esquina. */
export function ovalSign() {
  return canvasTexture(768, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e9f4fa'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#2fa8dd'
    ctx.fillRect(26, 26, w - 52, h - 52)
    oval(ctx, w / 2, h / 2, 250, 150, '#0d2238')
  })
}

/** Panel negro corrido detrás de la popular. */
export function popularBoard() {
  return canvasTexture(4096, 128, (ctx, w, h) => {
    ctx.fillStyle = '#0b0d11'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#e8edf1'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `700 62px ${FONT}`
    // al centro la frase pintada sobre la Popular; a los costados, sponsors
    ctx.fillText('AQUÍ NACÍ  ·  AQUÍ CRECÍ  ·  AQUÍ REÍ  ·  TAMBIÉN LLORÉ', w / 2, h / 2 + 4, w * 0.44)
    const t = [...SPONSORS.slice(0, 3), ...SPONSORS.slice(2, 5)]
    t.forEach((x, i) => ctx.fillText(x, i < 3 ? w * (0.04 + i * 0.085) : w * (0.79 + (i - 3) * 0.085), h / 2 + 4))
  })
}

/* ------------------------------------------------------------------ arquitectura exterior */

/** Fachada sur: hormigón con listones verticales y ventanas. Devuelve color + emisión nocturna. */
export function slatFacade() {
  const draw = (night: boolean) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = night ? '#000' : '#6f675c'
    ctx.fillRect(0, 0, w, h)
    const n = 46
    const cw = w / n
    for (let i = 0; i < n; i++) {
      const x = i * cw
      if (!night) {
        ctx.fillStyle = '#8c8376'
        ctx.fillRect(x, 0, cw * 0.42, h)
        ctx.fillStyle = '#4a443c'
        ctx.fillRect(x + cw * 0.42, 0, cw * 0.1, h)
      }
      const lit = (i * 37) % 11 < 6
      ctx.fillStyle = night ? (lit ? '#ffd9a0' : '#05070a') : '#232a33'
      ctx.fillRect(x + cw * 0.56, h * 0.16, cw * 0.36, h * 0.3)
      ctx.fillStyle = night ? ((i * 53) % 7 < 2 ? '#cfe6ff' : '#05070a') : '#1d242c'
      ctx.fillRect(x + cw * 0.56, h * 0.58, cw * 0.36, h * 0.3)
    }
    if (!night) {
      ctx.fillStyle = '#9b9287'
      ctx.fillRect(0, 0, w, h * 0.09)
      ctx.fillStyle = 'rgba(40,36,30,0.25)'
      for (let i = 0; i < 60; i++) ctx.fillRect(Math.random() * w, h * 0.09, 2 + Math.random() * 8, Math.random() * h * 0.5)
    }
  }
  return { map: canvasTexture(2048, 256, draw(false)), emissive: canvasTexture(2048, 256, draw(true)) }
}

/** Vidrios corridos (cabinas y fachada oeste). */
export function glassFacade(warm: string) {
  const draw = (night: boolean) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = night ? '#000' : '#1b2026'
    ctx.fillRect(0, 0, w, h)
    const n = 56
    const cw = w / n
    for (let i = 0; i < n; i++) {
      const g = ctx.createLinearGradient(0, 0, 0, h)
      if (night) {
        const on = (Math.floor(i / 2) * 29) % 9 < 7
        g.addColorStop(0, on ? warm : '#0a0d11')
        g.addColorStop(1, on ? '#6b4a22' : '#06080b')
      } else {
        // vidrio oscuro: refleja el cielo arriba y deja ver el interior en penumbra
        g.addColorStop(0, '#8fa9bb')
        g.addColorStop(0.28, '#4d6475')
        g.addColorStop(0.6, '#222c35')
        g.addColorStop(1, '#151b21')
      }
      ctx.fillStyle = g
      ctx.fillRect(i * cw + 2, 10, cw - 4, h - 20)
      if (!night && i % 2) {
        // persianas o gente detrás del vidrio, para que no se vea vacío
        ctx.fillStyle = 'rgba(10,14,18,.55)'
        ctx.fillRect(i * cw + 4, h * 0.55, cw - 8, h * 0.3)
      }
    }
    // travesaño a media altura
    ctx.fillStyle = night ? '#000' : '#14181d'
    ctx.fillRect(0, h * 0.42, w, 4)
  }
  return { map: canvasTexture(1792, 128, draw(false)), emissive: canvasTexture(1792, 128, draw(true)) }
}

/** Techo plano con paneles (terraza del edificio sur). */
export function panelRoof() {
  return canvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#7f7768'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = i % 2 ? '#94895f' : '#8a8172'
      ctx.fillRect((i * w) / 9 + 4, 6, w / 9 - 8, h - 12)
      ctx.fillStyle = 'rgba(255,255,255,0.08)'
      for (let k = 0; k < 7; k++) ctx.fillRect((i * w) / 9 + 4, 10 + k * 36, w / 9 - 8, 2)
    }
  })
}

/** Torre blanca del barrio. */
export function towerTexture() {
  const draw = (night: boolean) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = night ? '#000' : '#e9ebec'
    ctx.fillRect(0, 0, w, h)
    for (let f = 0; f < 26; f++)
      for (let c = 0; c < 6; c++) {
        const lit = ((f * 31 + c * 17) * 7) % 13 < 3
        ctx.fillStyle = night ? (lit ? '#ffcf8f' : '#000') : c % 3 === 1 ? '#aab3bb' : '#8f99a3'
        ctx.fillRect(14 + c * 40, 16 + f * 19.2, 24, 9)
      }
  }
  return { map: canvasTexture(256, 512, draw(false)), emissive: canvasTexture(256, 512, draw(true)) }
}

/** Ladrillo visto (cervecería). */
export function brickTexture() {
  const t = canvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#6d4636'
    ctx.fillRect(0, 0, w, h)
    for (let r = 0; r < 16; r++)
      for (let c = -1; c < 8; c++) {
        ctx.fillStyle = ['#8a4a36', '#7d4231', '#94543d', '#703a2b'][(r * 5 + c * 3 + 8) % 4]
        ctx.fillRect(c * 16 + (r % 2 ? 8 : 0), r * 8, 15, 7)
      }
  }, true)
  t.wrapT = THREE.RepeatWrapping
  return t
}

/** Grilla de reflectores de una torre de luz. */
export function lampTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#20252c'
    ctx.fillRect(0, 0, w, h)
    for (let r = 0; r < 6; r++)
      for (let c = 0; c < 6; c++) {
        const x = (c + 0.5) * (w / 6)
        const y = (r + 0.5) * (h / 6)
        const g = ctx.createRadialGradient(x, y, 1, x, y, 20)
        g.addColorStop(0, '#ffffff')
        g.addColorStop(0.7, '#e8eef5')
        g.addColorStop(1, '#3a424c')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(x, y, 19, 0, 7)
        ctx.fill()
      }
  })
}

/** Halo suave para luces (aditivo). `rays` agrega el destello en estrella de las torres. */
export function glowTexture(rays = false) {
  return canvasTexture(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.08, 'rgba(255,255,255,0.75)')
    g.addColorStop(0.25, 'rgba(255,255,255,0.18)')
    g.addColorStop(0.6, 'rgba(255,255,255,0.04)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    if (!rays) return
    ctx.globalCompositeOperation = 'lighter'
    ctx.translate(w / 2, h / 2)
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4)
      const l = i % 2 ? 80 : 124
      const gr = ctx.createLinearGradient(0, 0, l, 0)
      gr.addColorStop(0, 'rgba(255,255,255,0.5)')
      gr.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = gr
      ctx.beginPath()
      ctx.moveTo(0, -2.2)
      ctx.lineTo(l, 0)
      ctx.lineTo(0, 2.2)
      ctx.fill()
    }
  })
}

/** Red / alambrado. */
export function netTexture(step = 16) {
  const t = canvasTexture(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'
    ctx.lineWidth = 1.6
    for (let i = 0; i <= w; i += step) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i, h)
      ctx.moveTo(0, i)
      ctx.lineTo(w, i)
      ctx.stroke()
    }
  }, true)
  t.wrapT = THREE.RepeatWrapping
  return t
}

/** Cancha de básquet del playón detrás de Cuellar. */
export function courtTexture(base: string, zone: string) {
  return canvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = base
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'
    ctx.lineWidth = 4
    for (const [x, a] of [[0, 0], [w, Math.PI]] as const) {
      ctx.beginPath()
      ctx.ellipse(x, h / 2, 110, 100, a, -Math.PI / 2, Math.PI / 2)
      ctx.fillStyle = zone
      ctx.fill()
      ctx.stroke()
    }
    ctx.strokeRect(10, 10, w - 20, h - 20)
    ctx.beginPath()
    ctx.moveTo(w / 2, 10)
    ctx.lineTo(w / 2, h - 10)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(w / 2, h / 2, 34, 0, 7)
    ctx.stroke()
  })
}
