import { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useTicketStore } from '../store/useTicketStore'
import { PITCH } from '../data/stadium'
import { canvasTexture, drawCrest } from './textures'
import { day, time } from './mood'

const FONT = '"Barlow Condensed", "Arial Narrow", sans-serif'
const CELESTE = '#1191d6'

/* ------------------------------------------------ camisetas (textura que envuelve el torso: espalda a la izquierda, frente a la derecha) */
type Kit = 'belgrano' | 'arquero' | 'rival' | 'arqueroRival' | 'juez'

function umbro(ctx: CanvasRenderingContext2D, x: number, y: number, k: number) {
  ctx.lineWidth = 5 * k
  ctx.strokeStyle = '#0a0d10'
  for (const s of [1, 0.45]) {
    ctx.beginPath()
    ctx.moveTo(x - 34 * k * s, y)
    ctx.lineTo(x, y - 15 * k * s)
    ctx.lineTo(x + 34 * k * s, y)
    ctx.lineTo(x, y + 15 * k * s)
    ctx.closePath()
    ctx.stroke()
  }
  ctx.fillStyle = '#0a0d10'
  ctx.font = `800 ${24 * k}px Arial, sans-serif`
  ctx.fillText('umbro', x, y + 29 * k)
}

function macro(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, ink: string) {
  ctx.strokeStyle = ink
  ctx.fillStyle = ink
  ctx.lineWidth = 17 * k
  for (const r of [58, 36]) {
    ctx.beginPath()
    ctx.arc(x, y, r * k, Math.PI, 0)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(x, y - 2 * k, 18 * k, 0, 7)
  ctx.fill()
  ctx.font = `800 ${72 * k}px Arial, sans-serif`
  ctx.fillText('Macro', x, y + 58 * k)
}

function shirtTexture(kit: Kit, number: number, name: string) {
  return canvasTexture(1024, 512, (ctx, w, h) => {
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const base = { belgrano: CELESTE, arquero: '#e0d43a', rival: '#eef1f4', arqueroRival: '#3fae5a', juez: '#f0d232' }[kit]
    ctx.fillStyle = base
    ctx.fillRect(0, 0, w, h)
    // pliegues y brillo de la tela
    for (let i = 0; i < 46; i++) {
      const x = Math.random() * w
      const g = ctx.createLinearGradient(x, 0, x + 34, 0)
      g.addColorStop(0, 'rgba(255,255,255,0)')
      g.addColorStop(0.5, i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(0,20,60,0.09)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.fillRect(x, 0, 34, h)
    }
    const back = w * 0.25
    const front = w * 0.75
    const ink = kit === 'belgrano' ? '#0a0d10' : kit === 'rival' ? '#b3202a' : '#10141a'
    if (kit === 'rival') {
      ctx.fillStyle = '#c4242f'
      for (let i = 0; i < 12; i++) ctx.fillRect(i * (w / 12), 0, w / 24, h)
    }
    if (kit === 'belgrano') {
      // costados más oscuros y vivos negros
      ctx.fillStyle = 'rgba(8,70,130,0.55)'
      ctx.fillRect(0, 60, 26, h)
      ctx.fillRect(w - 26, 60, 26, h)
      ctx.fillRect(w / 2 - 26, 60, 52, h)
      ctx.fillStyle = '#0a0d10'
      ctx.fillRect(w / 2 - 40, 40, 80, 74)
      ctx.fillRect(0, 40, 40, 74)
      ctx.fillRect(w - 40, 40, 40, 74)
      // nuca y cuello en V
      ctx.fillRect(back - 62, 0, 124, 20)
      ctx.lineWidth = 11
      ctx.strokeStyle = '#0a0d10'
      ctx.beginPath()
      ctx.moveTo(front - 84, 0)
      ctx.lineTo(front, 92)
      ctx.lineTo(front + 84, 0)
      ctx.stroke()
      ctx.fillStyle = '#7a4f38'
      ctx.beginPath()
      ctx.moveTo(front - 76, 0)
      ctx.lineTo(front, 80)
      ctx.lineTo(front + 76, 0)
      ctx.fill()
      // hombros
      ctx.fillStyle = '#0a0d10'
      ctx.font = `800 25px ${FONT}`
      for (const [x, r] of [[front - 128, -0.32], [front + 128, 0.32]] as const) {
        ctx.save()
        ctx.translate(x, 62)
        ctx.rotate(r)
        ctx.fillText('SANOS', 0, 0)
        ctx.restore()
      }
      umbro(ctx, front - 78, 158, 1)
      drawCrest(ctx, front + 80, 166, 42, false)
      macro(ctx, front, 300, 1.05, '#0a0d10')
      // sello del dobladillo
      ctx.fillStyle = 'rgba(0,20,40,0.5)'
      ctx.fillRect(0, h - 12, w, 5)
    } else if (kit === 'arquero') {
      drawCrest(ctx, front + 80, 166, 42, false)
      umbro(ctx, front - 78, 158, 1)
      macro(ctx, front, 300, 1.05, '#10141a')
    }
    // espalda
    if (kit !== 'juez') {
      ctx.fillStyle = kit === 'rival' ? '#10141a' : ink
      if (kit === 'rival') {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(back - 92, 60, 184, 290)
        ctx.fillStyle = '#10141a'
      }
      ctx.font = `800 46px ${FONT}`
      ctx.fillText(name, back, 128, 190)
      ctx.font = `800 220px ${FONT}`
      ctx.fillText(String(number), back, 262)
    }
  })
}

/* ------------------------------------------------ cuerpo */
function paint(src: THREE.BufferGeometry, hex: string | ((x: number, y: number, z: number) => string)) {
  const g = src.index ? src.toNonIndexed() : src
  const pos = g.attributes.position
  const arr = new Float32Array(pos.count * 3)
  const c = new THREE.Color()
  for (let i = 0; i < pos.count; i++) c.set(typeof hex === 'string' ? hex : hex(pos.getX(i), pos.getY(i), pos.getZ(i))).toArray(arr, i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3))
  g.deleteAttribute('uv')
  return g
}

/** Segmento entre dos puntos (muslo, pierna, brazo). */
function limb(a: [number, number, number], b: [number, number, number], ra: number, rb: number, hex: Parameters<typeof paint>[1]) {
  const va = new THREE.Vector3(...a)
  const vb = new THREE.Vector3(...b)
  const dir = vb.clone().sub(va)
  const g = new THREE.CylinderGeometry(rb, ra, dir.length(), 10)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()))
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
  return paint(g, hex)
}
const ball = (x: number, y: number, z: number, r: number, hex: string, sx = 1, sy = 1, sz = 1) => paint(new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz).translate(x, y, z), hex)

const SKIN = ['#b07a58', '#8f5f42', '#c38c68', '#6d452f']
const HAIR = ['#17110d', '#2b1c12', '#0d0b0a', '#5a3d22']

/* ------------------------------------------------ cuerpo articulado (cadera, rodilla, hombro, codo) */
interface Parts {
  core: THREE.BufferGeometry
  thigh: [THREE.BufferGeometry, THREE.BufferGeometry]
  shin: [THREE.BufferGeometry, THREE.BufferGeometry]
  upper: [THREE.BufferGeometry, THREE.BufferGeometry]
  fore: [THREE.BufferGeometry, THREE.BufferGeometry]
}

function partsOf(kit: Kit, v: number): Parts {
  const skin = SKIN[v % 4]
  const hair = HAIR[(v * 3) % 4]
  const shorts = { belgrano: '#0c0f13', arquero: '#0c0f13', rival: '#f2f2f2', arqueroRival: '#1f5a31', juez: '#0c0f13' }[kit]
  const socks = { belgrano: '#0c0f13', arquero: '#0c0f13', rival: '#c4242f', arqueroRival: '#3fae5a', juez: '#0c0f13' }[kit]
  const sleeve = { belgrano: CELESTE, arquero: '#e0d43a', rival: '#eef1f4', arqueroRival: '#3fae5a', juez: '#f0d232' }[kit]
  const boots = v % 2 ? '#f4f4f4' : v % 3 ? '#ff5a2a' : '#1b1e22'
  const gloves = kit === 'arquero' || kit === 'arqueroRival' ? '#f0f0f0' : skin
  const core = mergeGeometries([
    paint(new THREE.CylinderGeometry(0.17, 0.2, 0.22, 14).scale(1, 1, 0.66).translate(0, 0.86, 0), shorts),
    limb([0, 1.4, 0], [0, 1.53, 0.01], 0.068, 0.06, skin),
    ball(0, 1.635, 0.015, 0.115, skin, 0.9, 1.16, 1),
    ball(0, 1.68, -0.022, 0.117, hair, 0.96, 0.96, 1),
    paint(new THREE.BoxGeometry(0.024, 0.034, 0.03).translate(0, 1.625, 0.128), skin),
    ...[-1, 1].flatMap((s) => [
      ball(s * 0.04, 1.65, 0.112, 0.013, '#14100e'),
      paint(new THREE.BoxGeometry(0.04, 0.008, 0.012).translate(s * 0.042, 1.675, 0.112), hair),
      ball(s * 0.104, 1.63, 0.01, 0.024, skin, 0.5, 1, 0.8),
    ]),
  ])!
  const side = (s: number) => ({
    // muslo (desde la cadera): pantalón y piel; pierna (desde la rodilla): media y botín
    thigh: mergeGeometries([limb([0, 0.02, 0], [s * 0.01, -0.26, 0.01], 0.105, 0.125, shorts), limb([s * 0.008, -0.2, 0.01], [s * 0.012, -0.4, 0.01], 0.085, 0.068, skin)])!,
    shin: mergeGeometries([
      limb([0, 0, 0], [s * 0.004, -0.36, -0.01], 0.068, 0.048, socks),
      paint(new THREE.BoxGeometry(0.095, 0.085, 0.25).translate(s * 0.004, -0.4, 0.05), boots),
    ])!,
    upper: mergeGeometries([ball(0, 0, 0, 0.09, sleeve, 1, 0.92, 1), limb([0, 0, 0], [s * 0.05, -0.17, 0], 0.088, 0.078, kit === 'belgrano' ? (x) => (Math.abs(x) < 0.03 ? '#0a0d10' : sleeve) : sleeve), limb([s * 0.05, -0.15, 0], [s * 0.07, -0.27, 0], 0.05, 0.046, skin)])!,
    fore: mergeGeometries([limb([0, 0, 0], [0, -0.25, 0.01], 0.046, 0.036, skin), ball(0, -0.29, 0.01, 0.05, gloves)])!,
  })
  const L = side(-1)
  const R = side(1)
  return { core, thigh: [L.thigh, R.thigh], shin: [L.shin, R.shin], upper: [L.upper, R.upper], fore: [L.fore, R.fore] }
}

/** Torso envuelto por la textura de la camiseta: hombros redondeados, cintura más angosta. */
function torsoGeometry() {
  const pts = [[0.232, 0], [0.222, 0.12], [0.232, 0.36], [0.252, 0.48], [0.242, 0.55], [0.18, 0.6], [0.075, 0.625]].map(([x, y]) => new THREE.Vector2(x, y))
  const g = new THREE.LatheGeometry(pts, 24, Math.PI / 2, Math.PI * 2)
  g.scale(1.08, 1, 0.66)
  g.translate(0, 0.83, 0)
  return g
}

/* ------------------------------------------------ jugada simulada */
// Belgrano defiende el arco de +z y ataca hacia -z. Formación 4-3-3 [x, z]
const LINEUP: [number, number, number, string][] = [
  [0, 49.5, 1, ''], [-24, 30, 4, ''], [-8, 34, 2, ''], [8, 34, 6, ''], [24, 30, 3, ''], [-14, 14, 5, ''], [0, 18, 8, ''],
  [14, 14, 11, ''], [-22, -6, 7, ''], [0, -4, 10, 'ZELARAYÁN'], [22, -6, 9, 'PASSERINI'],
]
const RIVAL: [number, number][] = [[0, -49.5], [-24, -30], [-8, -34], [8, -34], [24, -30], [-14, -15], [0, -19], [14, -15], [-20, 2], [0, 6], [20, 2]]
const HALF_L = PITCH.length / 2 - 1
const HALF_W = PITCH.width / 2 - 1
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

interface Actor {
  g: THREE.Group
  hip: THREE.Group[]
  knee: THREE.Group[]
  sh: THREE.Group[]
  el: THREE.Group[]
  team: 0 | 1 | 2 // 0 Belgrano, 1 rival, 2 árbitros
  role: 'gk' | 'field' | 'ref' | 'line'
  base: [number, number]
  pos: THREE.Vector2
  vel: THREE.Vector2
  phase: number
  yaw: number
  side?: number
}

interface BallState {
  pos: THREE.Vector3
  owner: number
  from: THREE.Vector2
  to: THREE.Vector2
  t: number
  dur: number
  lift: number
  target: number
  hold: number
}

function buildActor(kit: Kit, v: number, n: number, name: string, torso: THREE.BufferGeometry, mat: THREE.Material) {
  const P = partsOf(kit, v)
  const g = new THREE.Group()
  const shirt = new THREE.Mesh(torso, new THREE.MeshStandardMaterial({ map: shirtTexture(kit, n, name), roughness: 0.62, side: THREE.DoubleSide }))
  const mk = (geo: THREE.BufferGeometry, parent: THREE.Object3D) => {
    const m = new THREE.Mesh(geo, mat)
    m.castShadow = true
    m.raycast = () => undefined
    parent.add(m)
    return m
  }
  shirt.castShadow = true
  shirt.raycast = () => undefined
  const body = new THREE.Group() // se inclina al correr
  g.add(body)
  body.add(shirt)
  mk(P.core, body)
  const hip: THREE.Group[] = []
  const knee: THREE.Group[] = []
  const sh: THREE.Group[] = []
  const el: THREE.Group[] = []
  ;[-1, 1].forEach((s, k) => {
    const h = new THREE.Group()
    h.position.set(s * 0.1, 0.9, 0)
    g.add(h)
    mk(P.thigh[k], h)
    const kn = new THREE.Group()
    kn.position.set(s * 0.012, -0.4, 0.01)
    h.add(kn)
    mk(P.shin[k], kn)
    const a = new THREE.Group()
    a.position.set(s * 0.235, 1.36, 0)
    a.rotation.z = s * 0.08
    body.add(a)
    mk(P.upper[k], a)
    const e = new THREE.Group()
    e.position.set(s * 0.07, -0.27, 0)
    a.add(e)
    mk(P.fore[k], e)
    hip.push(h)
    knee.push(kn)
    sh.push(a)
    el.push(e)
  })
  g.userData.body = body
  return { g, hip, knee, sh, el }
}

export function Players() {
  const { root, actors, ballMesh, state } = useMemo(() => {
    const root = new THREE.Group()
    const torso = torsoGeometry()
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })
    const actors: Actor[] = []
    const add = (kit: Kit, v: number, n: number, name: string, team: Actor['team'], role: Actor['role'], base: [number, number]) => {
      const a = buildActor(kit, v, n, name, torso, mat)
      a.g.scale.setScalar(1.05)
      root.add(a.g)
      actors.push({ ...a, team, role, base, pos: new THREE.Vector2(base[0], base[1]), vel: new THREE.Vector2(), phase: Math.random() * 6, yaw: team === 0 ? Math.PI : 0 })
    }
    LINEUP.forEach(([x, z, n, name], i) => add(i ? 'belgrano' : 'arquero', i, n, name, 0, i ? 'field' : 'gk', [x, z]))
    RIVAL.forEach(([x, z], i) => add(i ? 'rival' : 'arqueroRival', i + 2, i + 1, '', 1, i ? 'field' : 'gk', [x, z]))
    add('juez', 1, 0, '', 2, 'ref', [6, 4])
    add('juez', 2, 0, '', 2, 'line', [HALF_W + 1.6, 10])
    add('juez', 3, 0, '', 2, 'line', [-HALF_W - 1.6, -10])
    actors[actors.length - 2].side = 1
    actors[actors.length - 1].side = -1
    const ballMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 2), new THREE.MeshStandardMaterial({ color: '#f7f7f7', roughness: 0.4 }))
    ballMesh.castShadow = true
    root.add(ballMesh)
    const state: BallState = { pos: new THREE.Vector3(0, 0.12, -4), owner: 9, from: new THREE.Vector2(), to: new THREE.Vector2(), t: 0, dur: 0, lift: 0, target: -1, hold: 1.5 }
    return { root, actors, ballMesh, state }
  }, [])

  // sombras suaves de las cuatro torres (de noche), siguen a cada jugador
  const blob = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.5, 1.7).rotateX(-Math.PI / 2).translate(0, 0, 0.85),
      new THREE.MeshBasicMaterial({ color: '#0c1f08', transparent: true, opacity: 0.22, depthWrite: false }),
      actors.length * 4,
    )
    m.frustumCulled = false
    m.raycast = () => undefined
    return m
  }, [actors])

  useFrame((_, dtRaw) => {
    const on = useTicketStore.getState().crowd
    root.visible = on
    blob.visible = on
    if (!on) return
    const dt = Math.min(dtRaw, 0.05)
    const b = state
    const players = actors.filter((a) => a.role === 'field' || a.role === 'gk')
    const ball2 = new THREE.Vector2(b.pos.x, b.pos.z)
    const owner = b.owner >= 0 ? actors[b.owner] : null
    const attacking = owner ? owner.team : b.target >= 0 ? actors[b.target].team : 0
    const dirOf = (team: number) => (team === 0 ? -1 : 1) // hacia dónde ataca

    // --- pelota
    if (owner) {
      const ahead = new THREE.Vector2(Math.sin(owner.yaw), Math.cos(owner.yaw)).multiplyScalar(0.55)
      b.pos.set(owner.pos.x + ahead.x, 0.12, owner.pos.y + ahead.y)
      b.hold -= dt
      if (b.hold <= 0) {
        // pase (o remate si está cerca del arco)
        const d = dirOf(owner.team)
        const goalZ = d * (HALF_L + 1)
        const near = Math.abs(goalZ - owner.pos.y) < 24 && owner.role === 'field'
        let target = -1
        let to: THREE.Vector2
        if (near && Math.random() < 0.45) {
          const keeper = actors.findIndex((a) => a.role === 'gk' && a.team !== owner.team)
          to = new THREE.Vector2((Math.random() - 0.5) * 6, goalZ - d * 1.2)
          target = keeper
        } else {
          const mates = players.map((a) => ({ a, i: actors.indexOf(a) })).filter(({ a }) => a.team === owner.team && a !== owner)
          const scored = mates.map(({ a, i }) => ({ i, s: (a.pos.y - owner.pos.y) * d + Math.random() * 22 - a.pos.distanceTo(owner.pos) * 0.35 }))
          scored.sort((p, q) => q.s - p.s)
          target = scored[0].i
          // a veces la intercepta un rival
          if (Math.random() < 0.18) {
            const rivals = players.filter((a) => a.team !== owner.team && a.role === 'field')
            rivals.sort((p, q) => p.pos.distanceTo(actors[target].pos) - q.pos.distanceTo(actors[target].pos))
            target = actors.indexOf(rivals[0])
          }
          const r = actors[target]
          to = r.pos.clone().add(r.vel.clone().multiplyScalar(0.6))
        }
        b.from.set(b.pos.x, b.pos.z)
        b.to.copy(to)
        const dist = b.from.distanceTo(b.to)
        b.dur = clamp(dist / 17, 0.35, 2.2)
        b.lift = dist > 28 ? dist * 0.12 : 0
        b.t = 0
        b.target = target
        b.owner = -1
      }
    } else {
      b.t += dt
      const f = Math.min(1, b.t / b.dur)
      const e = 1 - (1 - f) * (1 - f) * 0.35 - 0.0 // desacelera apenas
      const p = b.from.clone().lerp(b.to, Math.min(1, e * f + (1 - e) * f))
      b.pos.set(p.x, 0.12 + Math.sin(f * Math.PI) * b.lift, p.y)
      const r = b.target >= 0 ? actors[b.target] : null
      if (f >= 1 || (r && r.pos.distanceTo(p) < 0.9 && f > 0.4)) {
        b.owner = b.target >= 0 ? b.target : 0
        b.hold = actors[b.owner].role === 'gk' ? 1.6 : 0.9 + Math.random() * 2.2
      }
    }
    ballMesh.position.copy(b.pos)
    ballMesh.rotation.x += dt * 8

    // --- objetivos de cada uno
    const chaser = (team: number) => {
      let best = -1
      let bd = 1e9
      actors.forEach((a, i) => {
        if (a.team !== team || a.role !== 'field') return
        const d = a.pos.distanceTo(ball2)
        if (d < bd) {
          bd = d
          best = i
        }
      })
      return best
    }
    const press = chaser(attacking === 0 ? 1 : 0)
    actors.forEach((a, i) => {
      let tx = a.base[0]
      let tz = a.base[1]
      let speed = 3.2
      if (a.role === 'gk') {
        tx = clamp(ball2.x * 0.12, -3, 3)
        tz = a.base[1] - Math.sign(a.base[1]) * clamp((HALF_L - Math.abs(ball2.y)) * 0.04, 0, 4)
        speed = 2.5
      } else if (a.role === 'ref') {
        tx = ball2.x * 0.7 + 7
        tz = ball2.y + 5
        speed = 5
      } else if (a.role === 'line') {
        tx = a.side! * (HALF_W + 1.6)
        tz = clamp(ball2.y, a.side! > 0 ? -2 : -HALF_L, a.side! > 0 ? HALF_L : 2)
        speed = 5
      } else {
        const d = dirOf(a.team)
        const own = a.team === attacking
        // el bloque se corre con la pelota; el que ataca se adelanta, el que defiende se cierra
        tz = a.base[1] * (own ? 0.72 : 0.62) + ball2.y * 0.5 + (own ? d * 9 : -d * 3)
        tx = a.base[0] * (own ? 1.05 : 0.8) + ball2.x * 0.3
        if (i === press) {
          tx = ball2.x
          tz = ball2.y
          speed = 6.5
        }
        if (i === b.target && b.owner < 0) {
          tx = b.to.x
          tz = b.to.y
          speed = 6
        }
        if (i === b.owner) {
          tz = a.pos.y + d * 6
          tx = a.pos.x + Math.sin(i + b.hold) * 3
          speed = 5.2
        }
        tx = clamp(tx, -HALF_W, HALF_W)
        tz = clamp(tz, -HALF_L, HALF_L)
      }
      const want = new THREE.Vector2(tx - a.pos.x, tz - a.pos.y)
      const dist = want.length()
      const desired = dist > 0.3 ? want.multiplyScalar(Math.min(speed, dist * 1.2) / dist) : want.set(0, 0)
      a.vel.lerp(desired, Math.min(1, dt * 2.2))
      a.pos.addScaledVector(a.vel, dt)
      const s = a.vel.length()
      // mira hacia donde corre; parado, mira la pelota
      const look = s > 0.8 ? Math.atan2(a.vel.x, a.vel.y) : Math.atan2(ball2.x - a.pos.x, ball2.y - a.pos.y)
      let dy = look - a.yaw
      dy = Math.atan2(Math.sin(dy), Math.cos(dy))
      a.yaw += dy * Math.min(1, dt * 6)

      // --- zancada
      a.phase += dt * (s > 0.2 ? 2.3 + s * 0.85 : 0)
      const amp = clamp(s / 6.5, 0, 1)
      const sw = Math.sin(a.phase)
      a.hip[0].rotation.x = -sw * amp * 0.85
      a.hip[1].rotation.x = sw * amp * 0.85
      a.knee[0].rotation.x = Math.max(0, Math.sin(a.phase + 1.4)) * amp * 1.5 + 0.05
      a.knee[1].rotation.x = Math.max(0, Math.sin(a.phase + 1.4 + Math.PI)) * amp * 1.5 + 0.05
      a.sh[0].rotation.x = sw * amp * 0.75
      a.sh[1].rotation.x = -sw * amp * 0.75
      a.el[0].rotation.x = -0.35 - amp * 0.9
      a.el[1].rotation.x = -0.35 - amp * 0.9
      const body = a.g.userData.body as THREE.Group
      body.rotation.x = amp * 0.16
      a.g.position.set(a.pos.x, 0.02 + Math.abs(Math.cos(a.phase)) * amp * 0.06, a.pos.y)
      a.g.rotation.y = a.yaw
    })

    // sombras de torres
    const q = new THREE.Quaternion()
    const k = new THREE.Matrix4()
    const one = new THREE.Vector3(1, 1, 1)
    const up = new THREE.Vector3(0, 1, 0)
    const v = new THREE.Vector3()
    actors.forEach((a, i) => {
      for (let j = 0; j < 4; j++) {
        q.setFromAxisAngle(up, Math.PI / 4 + (j * Math.PI) / 2)
        blob.setMatrixAt(i * 4 + j, k.compose(v.set(a.pos.x, 0.05 + j * 0.002, a.pos.y), q, one))
      }
    })
    blob.instanceMatrix.needsUpdate = true
    ;(blob.material as THREE.MeshBasicMaterial).opacity = 0.22 * (1 - day.value)
    void time
  })
  return (
    <>
      <primitive object={root} />
      <primitive object={blob} />
    </>
  )
}
