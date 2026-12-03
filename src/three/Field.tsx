import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { PITCH, RING, SECTOR_BY_ID, eastS, formatARS, fromPrice, northS, rowD, rowY, rowsAt, southS, westS } from '../data/stadium'
import { useTicketStore } from '../store/useTicketStore'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Players } from './Players'
import { ribbon, ringPoint } from './ring'
import { blackBoard, canvasTexture, grassDetail, clothTexture, crestTexture, dugoutTexture, fasciaTexture, flagTexture, ledBandTexture, ledBoardTexture, netTexture, pitchTexture, popularBoard, signTexture } from './textures'
import { day, time } from './mood'

const L = PITCH.length
const W = PITCH.width
const noRay = () => null

/* ---------------- cancha ---------------- */
function Pitch() {
  // margen de 8 m: el césped llega hasta el alambrado de la Popular y el pasillo de la Preferencial
  const tex = useMemo(() => pitchTexture(L, W, 8), [])
  // césped: color del damero + hojitas finas que solo se notan de cerca
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 })
    const detail = grassDetail()
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uDetail = { value: detail }
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nuniform sampler2D uDetail;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          float gd = texture2D(uDetail, vMapUv * vec2(150.0, 100.0)).r;
          float gd2 = texture2D(uDetail, vMapUv * vec2(23.0, 15.0) + 0.37).r;
          diffuseColor.rgb *= 0.78 + gd * 0.32 + (gd2 - 0.5) * 0.1;`,
        )
    }
    return m
  }, [tex])
  return (
    <group rotation={[0, Math.PI / 2, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow raycast={noRay} material={mat}>
        <planeGeometry args={[L + 16, W + 16]} />
      </mesh>
      {[-1, 1].map((side) => (
        <Goal key={side} x={(side * L) / 2} dir={side} />
      ))}
    </group>
  )
}

function Goal({ x, dir }: { x: number; dir: number }) {
  const post = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, emissive: '#ffffff', emissiveIntensity: 0.15 }), [])
  const net = useMemo(() => {
    const t = netTexture()
    t.repeat.set(6, 2.4)
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
  }, [])
  return (
    <group position={[x, 0, 0]}>
      {[-3.66, 3.66].map((z) => (
        <mesh key={z} position={[0, 1.22, z]} material={post} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 2.44, 10]} />
        </mesh>
      ))}
      <mesh position={[0, 2.44, 0]} rotation={[Math.PI / 2, 0, 0]} material={post}>
        <cylinderGeometry args={[0.07, 0.07, 7.32, 10]} />
      </mesh>
      <mesh position={[dir * 1.9, 1.22, 0]} rotation={[0, Math.PI / 2, 0]} material={net}>
        <planeGeometry args={[7.32, 2.44]} />
      </mesh>
      <mesh position={[dir * 0.95, 2.4, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} material={net}>
        <planeGeometry args={[7.32, 1.9]} />
      </mesh>
      {[-3.66, 3.66].map((z) => (
        <mesh key={z} position={[dir * 0.95, 1.22, z]} material={net}>
          <planeGeometry args={[1.9, 2.44]} />
        </mesh>
      ))}
    </group>
  )
}

/* ---------------- carteles LED perimetrales ---------------- */
function LedBoards() {
  const tex = useMemo(() => ledBoardTexture(), [])
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide }), [tex])
  useFrame((_, dt) => {
    tex.offset.x = (tex.offset.x + dt * 0.01) % 1
    mat.color.setScalar(1.15 - 0.25 * day.value)
  })
  const boards = useMemo(() => {
    const h = 0.95
    const rep = h * 128 // un ciclo completo de avisos cada ~120 m
    const mk = (len: number, hh: number, off: number) => {
      const g = new THREE.PlaneGeometry(len, hh)
      const uv = g.attributes.uv as THREE.BufferAttribute
      for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * (len / (rep * (hh / h))) + off)
      return g
    }
    // en Heredia no hay carteles (ahí están los bancos): este y las dos cabeceras
    return [
      { g: mk(L, h, 0), pos: [35.6, h / 2 + 0.05, 0], rot: [0, -Math.PI / 2, 0] },
      { g: mk(64, h, 0.3), pos: [0, h / 2 + 0.05, -L / 2 - 3.2], rot: [0, 0, 0] },
      { g: mk(60, h, 0.6), pos: [2, h / 2 + 0.05, L / 2 + 2.6], rot: [0, Math.PI, 0] },
      // alfombras 3D a los costados de los arcos
      ...[-1, 1].flatMap((sx) => [
        { g: mk(26, 1.5, 0.13 * sx + 0.5), pos: [sx * 18, 0.42, -L / 2 - 2], rot: [-1.05, 0, 0] },
        { g: mk(24, 1.5, 0.37 * sx + 0.5), pos: [sx * 17, 0.42, L / 2 + 1.6], rot: [1.05, Math.PI, 0] },
      ]),
    ] as unknown as { g: THREE.BufferGeometry; pos: [number, number, number]; rot: [number, number, number] }[]
  }, [])
  return (
    <group>
      {boards.map((b, i) => (
        <mesh key={i} geometry={b.g} position={b.pos} rotation={b.rot} material={mat} raycast={noRay} />
      ))}
    </group>
  )
}

/* ---------------- frentes, franja entre bandejas ---------------- */
function Fascias() {
  const mode = useTicketStore((s) => s.mode)
  const matchId = useTicketStore((s) => s.matchId)
  const club = useMemo(() => fasciaTexture('CLUB ATLÉTICO BELGRANO  ·  1905  ·  EL GIGANTE DE ALBERDI', '#ffffff', '#1a2532', '#6cc5e8'), [])
  const trapo = useMemo(() => blackBoard(), [])
  const celesteTex = useMemo(() => canvasTexture(8, 8, (ctx, w, h) => ((ctx.fillStyle = '#4ea8de'), ctx.fillRect(0, 0, w, h))), [])
  const premium = useMemo(() => fasciaTexture('PLATEA CELESTE  ·  BELGRANO', '#eaf6fd', '#1b2531', '#2fa8dd'), [])
  // la Preferencial tiene el muro del frente pintado de celeste (foto desde la Cuellar)
  const prefFront = useMemo(() => fasciaTexture('PREFERENCIAL PTE. ALFREDO ESCUTI  ·  BELGRANO', '#ffffff', '#4aa6dc', '#ffffff'), [])
  const alta = SECTOR_BY_ID.cuellaralta
  const band = useMemo(
    () => {
      const p = fromPrice(alta, mode, matchId)
      return ledBandTexture(p ? `CUELLAR ALTA  ·  DESDE ${formatARS(p)}` : 'TRIBUNA TOMÁS CUELLAR', 'CLUB ATLÉTICO BELGRANO')
    },
    [mode, matchId, alta],
  )
  useEffect(() => () => band.dispose(), [band])

  const items = useMemo(() => {
    const out: { geo: THREE.BufferGeometry; tex: THREE.Texture; glow: number }[] = []
    const fr = (id: string, s0: number, s1: number, tex: THREE.Texture, yb = 0.15, extra = 0) => {
      const t = SECTOR_BY_ID[id].tier
      const yt = t.y0 + extra
      out.push({ geo: ribbon(s0, s1, t.d0 - 0.04, yb, yt, (yt - yb) * 15.5), tex, glow: 0.25 })
    }
    fr('popular', northS(-46), northS(38.6), trapo, 0.1)
    fr('superceleste', westS(46), westS(9.5), premium)
    fr('superceleste', westS(-8), westS(-46), premium)
    fr('cuellarbaja', eastS(-57.6), eastS(57.6), club, 0.15, 0.1)
    fr('preferencial', southS(37.5), 5.9, prefFront, 0.1, 0.35)
    {
      // borde de arriba pintado de celeste, siguiendo el angostamiento del codo
      const sec = SECTOR_BY_ID.preferencial
      const t = sec.tier
      const yTop = (s: number) => rowY(t, Math.max(0, Math.ceil(rowsAt(sec, s)) - 1))
      out.push({ geo: ribbon(southS(37.5), 5.97, (s) => rowD(t, rowsAt(sec, s)) - 0.03, (s) => yTop(s) + 0.45, (s) => yTop(s) + 1.1, 1e6), tex: celesteTex, glow: 0.05 })
    }
    const t = alta.tier
    out.push({ geo: ribbon(2, 3, t.d0 - 0.06, t.y0 - t.frontDrop! + 0.05, t.y0 + 0.35, (t.frontDrop! + 0.3) * 20), tex: band, glow: 0.06 })
    return out
  }, [club, trapo, premium, prefFront, celesteTex, band, alta])

  return (
    <group>
      {items.map((it, i) => (
        <mesh key={i} geometry={it.geo} raycast={noRay}>
          <meshStandardMaterial map={it.tex} side={THREE.DoubleSide} roughness={0.6} emissiveMap={it.tex} emissive="#ffffff" emissiveIntensity={it.glow} />
        </mesh>
      ))}
    </group>
  )
}

/* ---------------- trapos: 1905 en Cuellar y tirantes en la Popular ---------------- */
function Trapos() {
  const refCuellar = useRef<THREE.Group>(null)
  const refPopular = useRef<THREE.Group>(null)

  const digits = useMemo(() => {
    const t = SECTOR_BY_ID.cuellarbaja.tier
    const a = { d: rowD(t, 1), y: rowY(t, 1) + 1.75 }
    const b = { d: rowD(t, 14), y: rowY(t, 14) + 1.75 }
    const len = Math.hypot(b.d - a.d, b.y - a.y)
    const slope = Math.atan2(b.y - a.y, b.d - a.d)
    return ['1', '9', '0', '5'].map((c, i) => ({
      tex: clothTexture(c),
      pos: [RING.hx + (a.d + b.d) / 2, (a.y + b.y) / 2, -21.4 + i * 14.28] as [number, number, number],
      len,
      slope,
    }))
  }, [])

  const straps = useMemo(() => {
    const t = SECTOR_BY_ID.popular.tier
    const pos: number[] = []
    const col: number[] = []
    const A = { z: -RING.zN - rowD(t, 18), y: rowY(t, 18) + 1.9 }
    const B = { z: -RING.zN - rowD(t, 0) + 0.6, y: rowY(t, 0) + 1.5 }
    const c1 = new THREE.Color('#35b6e6')
    const c2 = new THREE.Color('#1583b3')
    for (let i = 0; i < 15; i++) {
      // se abren hacia adelante, como los tirantes reales
      const xt = -13 + i * 1.86
      const xb = xt * 1.25
      const w = 0.42 + ((i * 7) % 3) * 0.16
      const N = 8
      for (let k = 0; k < N; k++) {
        const p = (f: number, side: number) => {
          const sag = Math.sin(f * Math.PI) * -0.25
          return [xt + (xb - xt) * f + side * w, A.y + (B.y - A.y) * f + sag, A.z + (B.z - A.z) * f]
        }
        const [a, b, c, d] = [p(k / N, -1), p(k / N, 1), p((k + 1) / N, -1), p((k + 1) / N, 1)]
        pos.push(...a, ...c, ...b, ...b, ...c, ...d)
        const cc = i % 3 === 1 ? c2 : c1
        for (let v = 0; v < 6; v++) col.push(cc.r, cc.g, cc.b)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  }, [])

  useFrame(() => {
    const s = useTicketStore.getState()
    const inStand = s.phase !== 'overview'
    if (refCuellar.current) refCuellar.current.visible = s.crowd && !(inStand && (s.sectorId === 'cuellarbaja' || s.sectorId === 'palcos'))
    if (refPopular.current) refPopular.current.visible = s.crowd && !(inStand && s.sectorId === 'popular')
  })

  return (
    <group>
      <group ref={refCuellar}>
        {digits.map((d, i) => (
          <group key={i} position={d.pos} rotation={[0, -Math.PI / 2, 0]}>
            {/* local: x a lo largo de la tribuna, -z hacia arriba de la grada */}
            <mesh rotation={[-Math.PI / 2 + d.slope, 0, 0]} raycast={noRay}>
              <planeGeometry args={[4.4, d.len, 1, 1]} />
              <meshStandardMaterial map={d.tex} side={THREE.DoubleSide} roughness={0.85} emissive="#ffffff" emissiveMap={d.tex} emissiveIntensity={0.12} />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={refPopular}>
        <mesh geometry={straps} raycast={noRay}>
          <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.85} emissive="#0e5f8c" emissiveIntensity={0.35} />
        </mesh>
      </group>
    </group>
  )
}

/* ---------------- alambrados ---------------- */
function Fences() {
  const { posts, rails, nets } = useMemo(() => {
    const posts: { x: number; z: number; h: number }[] = []
    const add = (s0: number, s1: number, d: number, every: number, h: number, len: number) => {
      const n = Math.max(1, Math.round(len / every))
      for (let i = 0; i <= n; i++) {
        const p = ringPoint(s0 + ((s1 - s0) * i) / n, d)
        posts.push({ x: p.x, z: p.z, h })
      }
    }
    // norte: alambrado alto al borde del césped; detrás queda el playón de hormigón hasta la Popular
    const dN = 59.6 - RING.zN
    // sur: alambrado sobre el frente de la Preferencial
    const dS = SECTOR_BY_ID.preferencial.tier.d0 - 0.15
    add(northS(-46), northS(35.5), dN, 4.6, 2.6, 82)
    add(southS(38), 4.999, dS, 5.4, 4.6, 68)
    const net = (s0: number, s1: number, d: number, y1: number) => {
      const g = ribbon(s0, s1, d, 1.2, y1, 6)
      const uv = g.attributes.uv as THREE.BufferAttribute
      for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * ((y1 - 1.2) / 6))
      return g
    }
    return {
      posts,
      nets: [net(northS(-46), northS(35.5), dN, 2.6), net(southS(38), 4.999, dS, 4.6)],
      rails: [
        ...[2.6].map((y) => ribbon(northS(-46), northS(35.5), dN, y - 0.05, y + 0.05, 1)),
        ...[2.9, 4.6].map((y) => ribbon(southS(38), 4.999, dS, y - 0.04, y + 0.04, 1)),
      ],
    }
  }, [])
  const netTex = useMemo(() => netTexture(8), [])
  const ref = useRef<THREE.InstancedMesh>(null)
  useEffect(() => {
    const m = new THREE.Matrix4()
    posts.forEach((p, i) => {
      m.makeScale(0.16, p.h, 0.16).setPosition(p.x, p.h / 2, p.z)
      ref.current!.setMatrixAt(i, m)
    })
    ref.current!.instanceMatrix.needsUpdate = true
    ref.current!.computeBoundingSphere()
  }, [posts])
  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, undefined, posts.length]} raycast={noRay}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#d7dee4" roughness={0.5} />
      </instancedMesh>
      {rails.map((g, i) => (
        <mesh key={i} geometry={g} raycast={noRay}>
          <meshStandardMaterial color="#d7dee4" side={THREE.DoubleSide} />
        </mesh>
      ))}
      {nets.map((g, i) => (
        <mesh key={i} geometry={g} raycast={noRay} renderOrder={2}>
          <meshBasicMaterial map={netTex} transparent opacity={0.1} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

/* ---------------- túnel y bancos en el centro de Heredia (recedidos bajo la platea) ---------------- */
function Tunnel() {
  const fascia = useMemo(
    () =>
      canvasTexture(1400, 60, (ctx, w, h) => {
        ctx.fillStyle = '#14171b'
        ctx.fillRect(0, 0, w, h)
        ctx.textAlign = 'left'
        ctx.textBaseline = 'middle'
        ctx.font = '600 30px "Barlow Condensed", sans-serif'
        for (let i = 0; i < 4; i++) {
          const x = 40 + i * 350
          ctx.fillStyle = '#e9eef2'
          ctx.fillText('Club Atlético ', x, h / 2 + 2)
          ctx.fillStyle = '#2fa8dd'
          ctx.fillText('Belgrano', x + 152, h / 2 + 2)
        }
      }),
    [],
  )
  const roof = useMemo(() => dugoutTexture(), [])
  const back = useMemo(
    () =>
      canvasTexture(1024, 220, (ctx, w, h) => {
        ctx.fillStyle = '#7d1a1f'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = 'rgba(255,255,255,.6)'
        ctx.font = '700 30px "Barlow Condensed", sans-serif'
        for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) ctx.fillText('GATORADE', 14 + i * 130 + (r % 2) * 60, 46 + r * 50)
      }),
    [],
  )
  const crest = useMemo(() => crestTexture(), [])
  const sign = useMemo(
    () =>
      signTexture(1536, 200, '#141a20', [
        { t: 'EL GIGANTE DE ALBERDI', size: 104, y: 74, color: '#5fc3ec' },
        { t: 'Estadio Julio César Villagra', size: 50, y: 158, color: '#e6eef3' },
      ]),
    [],
  )
  // butaca deportiva negra con cabezal y costados
  const seat = useMemo(() => {
    const b = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z)
    return mergeGeometries([
      b(0.46, 0.16, 0.5, 0, 0.42, 0.06), b(0.42, 0.72, 0.14, 0, 0.86, -0.2, -0.16), b(0.3, 0.24, 0.12, 0, 1.3, -0.28, -0.16),
      b(0.1, 0.6, 0.2, -0.25, 0.8, -0.14, -0.16), b(0.1, 0.6, 0.2, 0.25, 0.8, -0.14, -0.16), b(0.1, 0.18, 0.5, -0.25, 0.48, 0.06), b(0.1, 0.18, 0.5, 0.25, 0.48, 0.06), b(0.16, 0.34, 0.2, 0, 0.17, 0),
    ])!
  }, [])
  const seats = useMemo(() => {
    const list: [number, number, number][] = []
    for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) list.push([s * 5.1 + (i - 4) * 0.74, 0.12 + r * 0.32, -2.1 - r * 1.15])
    const m = new THREE.InstancedMesh(seat, new THREE.MeshStandardMaterial({ color: '#2b2f35', roughness: 0.45, emissive: '#15181c', emissiveIntensity: 0.9 }), list.length)
    const badge = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.19, 0.19).rotateX(-0.16), new THREE.MeshStandardMaterial({ map: crest, transparent: true, alphaTest: 0.3 }), list.length)
    const k = new THREE.Matrix4()
    list.forEach(([x, y, z], i) => {
      m.setMatrixAt(i, k.makeTranslation(x, y, z))
      badge.setMatrixAt(i, k.makeTranslation(x, y + 1.3, z - 0.205))
    })
    for (const q of [m, badge]) {
      q.frustumCulled = false
      q.raycast = () => undefined
    }
    return [m, badge]
  }, [seat, crest])
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4a535c', roughness: 0.85, emissive: '#171c21', emissiveIntensity: 0.6 }), [])
  return (
    <group position={[-RING.hx, 0, 0.7]} rotation={[0, Math.PI / 2, 0]}>
      {/* local: +z hacia la cancha, x a lo largo. Cuerpo del túnel, detrás de los bancos */}
      <mesh position={[0, 1.75, -6.6]} material={dark} castShadow receiveShadow raycast={noRay}>
        <boxGeometry args={[17.2, 3.5, 4.8]} />
      </mesh>
      {[-8.75, 8.75].map((x) => (
        <mesh key={x} position={[x, 1.35, -3.6]} material={dark} castShadow raycast={noRay}>
          <boxGeometry args={[0.4, 2.7, 6]} />
        </mesh>
      ))}
      <mesh position={[0, 4, -6.6]} raycast={noRay}>
        <boxGeometry args={[17.4, 1.1, 0.14]} />
        <meshStandardMaterial color="#39424c" transparent opacity={0.5} />
      </mesh>
      <mesh position={[0, 3.35, -4.12]} raycast={noRay}>
        <planeGeometry args={[11, 1.4]} />
        <meshStandardMaterial map={sign} emissiveMap={sign} emissive="#ffffff" emissiveIntensity={0.35} />
      </mesh>
      {/* boca del túnel */}
      <mesh position={[0, 1.15, -4.15]} raycast={noRay}>
        <planeGeometry args={[2.1, 2.3]} />
        <meshBasicMaterial color="#05070a" />
      </mesh>
      {[-1.15, 1.15].map((x) => (
        <mesh key={x} position={[x, 1, -2.4]} raycast={noRay}>
          <boxGeometry args={[0.16, 2, 3.4]} />
          <meshStandardMaterial color="#1b2026" />
        </mesh>
      ))}
      {/* césped sintético y tarima */}
      <mesh position={[0, 0.045, -0.1]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRay} receiveShadow>
        <planeGeometry args={[44, 2.4]} />
        <meshStandardMaterial color="#3f7a4c" roughness={1} />
      </mesh>
      {[-5.1, 5.1].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.06, -2.4]} raycast={noRay}>
            <boxGeometry args={[7, 0.14, 2.6]} />
            <meshStandardMaterial color="#274a30" roughness={1} />
          </mesh>
          <mesh position={[0, 0.2, -3.3]} raycast={noRay}>
            <boxGeometry args={[7, 0.4, 1.2]} />
            <meshStandardMaterial color="#15181c" />
          </mesh>
          <mesh position={[0, 1.2, -4.02]} raycast={noRay}>
            <planeGeometry args={[7, 2.2]} />
            <meshStandardMaterial map={back} roughness={0.8} emissive="#ffffff" emissiveMap={back} emissiveIntensity={0.18} />
          </mesh>
          {/* techo volado, inclinado hacia la cancha */}
          <mesh position={[0, 2.5, -2.5]} rotation={[0.06, 0, 0]} castShadow raycast={noRay}>
            <boxGeometry args={[7.5, 0.14, 4.2]} />
            <meshStandardMaterial color="#1a1e23" roughness={0.8} />
          </mesh>
          <mesh position={[0, 2.585, -2.5]} rotation={[-Math.PI / 2 + 0.06, 0, 0]} raycast={noRay}>
            <planeGeometry args={[7.3, 1.85]} />
            <meshStandardMaterial map={roof} roughness={1} color="#c8ccd0" />
          </mesh>
          <mesh position={[0, 2.42, -0.39]} raycast={noRay}>
            <planeGeometry args={[7.5, 0.32]} />
            <meshStandardMaterial map={fascia} emissiveMap={fascia} emissive="#ffffff" emissiveIntensity={0.25} />
          </mesh>
          {[-3.4, 3.4].map((sx) => (
            <mesh key={sx} position={[sx, 1.2, -0.9]} raycast={noRay}>
              <boxGeometry args={[0.09, 2.4, 0.09]} />
              <meshStandardMaterial color="#2b3138" />
            </mesh>
          ))}
        </group>
      ))}
      {seats.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </group>
  )
}

/* ---------------- trapos de filiales y banderitas de mano ---------------- */
function Banners() {
  const ref = useRef<THREE.Group>(null)
  const items = useMemo(() => {
    const t = SECTOR_BY_ID.cuellaralta.tier
    const mk = (text: string, z: number, w: number, fg: string, bg: string) => {
      const tex = canvasTexture(1024, 160, (ctx, cw, ch) => {
        ctx.fillStyle = bg
        ctx.fillRect(0, 0, cw, ch)
        for (let i = 0; i < 18; i++) {
          ctx.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,30,60'},.07)`
          ctx.fillRect(Math.random() * cw, 0, 10 + Math.random() * 40, ch)
        }
        ctx.fillStyle = fg
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = '800 112px "Barlow Condensed", sans-serif'
        ctx.fillText(text, cw / 2, ch / 2 + 8, cw * 0.94)
      })
      return { tex, pos: [RING.hx + t.d0 - 0.22, t.y0 - 0.45, z] as [number, number, number], w }
    }
    return [
      mk('FILIAL NOROESTE PIRATA', -40, 20, '#ffffff', '#2aa6cf'),
      mk('QUE NOS LLEVA A ESTE RITUAL', 33, 22, '#12181e', '#4fbfe0'),
      mk('FILIAL CARLOS PAZ', -8, 11, '#12181e', '#e9eef0'),
      mk('LOS PIRATAS CELESTES', 12, 15, '#ffffff', '#12161b'),
    ]
  }, [])
  const hand = useMemo(() => {
    const spots: [number, number, number, number][] = []
    const rnd = (i: number) => Math.abs(Math.sin(i * 57.3) * 43758.5) % 1
    const b = SECTOR_BY_ID.cuellaralta.tier
    const l = SECTOR_BY_ID.cuellarbaja.tier
    const p = SECTOR_BY_ID.popular.tier
    for (let i = 0; i < 110; i++) {
      const r = Math.floor(rnd(i) * 22)
      spots.push([RING.hx + rowD(b, r), rowY(b, r) + 1.2, -54 + rnd(i + 500) * 108, 0.8 + rnd(i + 900) * 0.7])
    }
    for (let i = 0; i < 46; i++) {
      const r = Math.floor(rnd(i + 200) * 13)
      spots.push([RING.hx + rowD(l, r), rowY(l, r) + 1.2, -48 + rnd(i + 300) * 96, 0.7 + rnd(i + 100) * 0.6])
    }
    for (let i = 0; i < 40; i++) {
      const r = Math.floor(rnd(i + 700) * 18)
      spots.push([-44 + rnd(i + 800) * 80, rowY(p, r) + 1.3, -RING.zN - rowD(p, r), 0.8 + rnd(i + 60) * 0.7])
    }
    const geo = new THREE.PlaneGeometry(1.1, 0.75, 6, 3).translate(0.55, 0.9, 0)
    const mat = new THREE.MeshLambertMaterial({ color: '#49bfe6', side: THREE.DoubleSide, emissive: '#0d5f86', emissiveIntensity: 0.25 })
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = time
      sh.vertexShader =
        'uniform float uTime;\n' +
        sh.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float ph = instanceMatrix[3].x * 1.3 + instanceMatrix[3].z * 0.7;
          transformed.z += sin(position.x * 6.0 - uTime * 7.0 + ph) * 0.14 * position.x;
          float a = sin(uTime * 2.4 + ph) * 0.8;
          transformed.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * transformed.xy;
          transformed *= step(9.0, distance(instanceMatrix[3].xyz, cameraPosition));`,
        )
    }
    const m = new THREE.InstancedMesh(geo, mat, spots.length)
    const k = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    spots.forEach(([x, y, z, s], i) => m.setMatrixAt(i, k.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (i < 156 ? Math.PI / 2 : 0) + rnd(i) * 0.9), new THREE.Vector3(s, s, s))))
    m.frustumCulled = false
    m.raycast = () => undefined
    return m
  }, [])
  useFrame(() => {
    const s = useTicketStore.getState()
    const focus = s.phase !== 'overview' ? s.sectorId : null
    if (ref.current) ref.current.visible = s.crowd && focus !== 'palcos'
    hand.visible = s.crowd && !(focus && ['cuellaralta', 'cuellarbaja', 'popular', 'palcos'].includes(focus) && s.phase === 'stand')
  })
  return (
    <>
      <group ref={ref}>
        {items.map((b, i) => (
          <mesh key={i} position={b.pos} rotation={[0, -Math.PI / 2, 0]} raycast={noRay}>
            <planeGeometry args={[b.w, 2.2, 12, 1]} />
            <meshStandardMaterial map={b.tex} side={THREE.DoubleSide} roughness={0.9} emissive="#ffffff" emissiveMap={b.tex} emissiveIntensity={0.1} />
          </mesh>
        ))}
      </group>
      <primitive object={hand} />
    </>
  )
}

/* ---------------- personal de campo: seguridad, fotógrafos, cuerpo técnico ---------------- */
function Staff() {
  const group = useMemo(() => {
    const box = (w: number, h: number, d: number, y: number) => new THREE.BoxGeometry(w, h, d).translate(0, y, 0)
    const vest = mergeGeometries([box(0.5, 0.62, 0.3, 1.2)])!
    const rest = mergeGeometries([box(0.4, 0.88, 0.26, 0.45), new THREE.BoxGeometry(0.22, 0.26, 0.24).translate(0, 1.66, 0)])!
    const list: { x: number; z: number; c: string }[] = []
    const add = (x: number, z: number, c: string) => list.push({ x, z, c })
    for (let i = 0; i < 12; i++) add(-27 + i * 4.9, -56.6, i % 3 ? '#d9f24a' : '#ff6a1f')
    for (let i = 0; i < 12; i++) add(-25 + i * 4.9, 55.5, i % 3 ? '#d9f24a' : '#ff6a1f')
    for (let i = 0; i < 7; i++) add(36, -42 + i * 14, '#d9f24a')
    for (let i = 0; i < 4; i++) add(-35.1, -44 + i * 5, '#ff6a1f')
    for (const [x, z] of [[-30, -54.6], [-16, -55], [13, -55], [26, -54.8], [-14, 54.8], [15, 54.6]]) add(x, z, '#2a3038')
    add(-34.8, 8, '#1a2530')
    add(-34.8, -6, '#1a2530')
    add(-34.9, 13, '#e0457b')
    const meshes = [
      new THREE.InstancedMesh(vest, new THREE.MeshLambertMaterial(), list.length),
      new THREE.InstancedMesh(rest, new THREE.MeshLambertMaterial({ color: '#2a2622' }), list.length),
    ]
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    list.forEach((s, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-s.x, -s.z) + (i % 2 ? Math.PI : 0))
      m.compose(new THREE.Vector3(s.x, 0.03, s.z), q, new THREE.Vector3(1, 1, 1))
      meshes.forEach((k) => k.setMatrixAt(i, m))
      meshes[0].setColorAt(i, new THREE.Color(s.c))
    })
    const g = new THREE.Group()
    meshes.forEach((k) => {
      k.frustumCulled = false
      k.castShadow = true
      k.raycast = () => undefined
      g.add(k)
    })
    // banderines del córner
    for (const [x, z] of [[-34, -52.5], [34, -52.5], [-34, 52.5], [34, 52.5]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), new THREE.MeshLambertMaterial({ color: '#f2f2f2' }))
      pole.position.set(x, 0.8, z)
      const f = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.35), new THREE.MeshLambertMaterial({ color: '#2fa8dd', side: THREE.DoubleSide }))
      f.position.set(x + 0.25, 1.4, z)
      g.add(pole, f)
    }
    return g
  }, [])
  useFrame(() => {
    group.visible = useTicketStore.getState().crowd
  })
  return <primitive object={group} />
}

/* ---------------- playón de la Popular y pasillo de la Preferencial ---------------- */
function Aprons() {
  const tex = useMemo(() => {
    const t = canvasTexture(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#aaa69d'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 2600; i++) {
        ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '40,40,35'},${Math.random() * 0.06})`
        ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 8, 2 + Math.random() * 8)
      }
      // juntas de las losas cada 4 m
      ctx.fillStyle = 'rgba(60,58,52,0.35)'
      ctx.fillRect(0, 0, w, 3)
      ctx.fillRect(0, 0, 3, h)
    })
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    return t
  }, [])
  const pop = SECTOR_BY_ID.popular.tier
  const pref = SECTOR_BY_ID.preferencial.tier
  const zN0 = -59.9
  const zN1 = -RING.zN - pop.d0
  const zS1 = RING.zS + pref.d0
  return (
    <group>
      <mesh position={[-3, 0.035, (zN0 + zN1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow raycast={noRay}>
        <planeGeometry args={[90, zN0 - zN1]} />
        <meshStandardMaterial map={tex} map-repeat={[90 / 4, (zN0 - zN1) / 4]} roughness={1} />
      </mesh>
      <mesh position={[6, 0.035, (60.4 + zS1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow raycast={noRay}>
        <planeGeometry args={[76, zS1 - 60.4]} />
        <meshStandardMaterial map={tex} map-repeat={[76 / 4, (zS1 - 60.4) / 4]} roughness={1} />
      </mesh>
      {/* pasillos de hormigón al pie de Heredia y de Cuellar (foto de dron: franja gris entre el césped y la platea) */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * (RING.hx + 0.2), 0.034, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow raycast={noRay}>
          <planeGeometry args={[2.6, 112]} />
          <meshStandardMaterial map={tex} map-repeat={[2.6 / 4, 112 / 4]} roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

/* ---------------- panel negro detrás de la popular ---------------- */
function PopularBoard() {
  const tex = useMemo(() => popularBoard(), [])
  const t = SECTOR_BY_ID.popular.tier
  const d = rowD(t, 18) + t.rowDepth + 0.1
  const y = rowY(t, 18) + 1.1
  return (
    <mesh position={[-3.7, y + 0.95, -RING.zN - d]} raycast={noRay} castShadow>
      <boxGeometry args={[84.4, 1.9, 0.25]} />
      <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.25} roughness={0.7} />
    </mesh>
  )
}

/* ---------------- banderas ---------------- */
function Flags() {
  const { mesh } = useMemo(() => {
    const spots: [number, number, number, number][] = [] // x, y, z, tamaño
    const pt = SECTOR_BY_ID.preferencial.tier
    const pp = SECTOR_BY_ID.popular.tier
    const rnd = (i: number) => Math.abs(Math.sin(i * 91.7) * 43758.5) % 1
    for (let i = 0; i < 9; i++) {
      const r = Math.floor(3 + rnd(i) * 20)
      spots.push([-26 + i * 7, rowY(pt, r) + 1.6, RING.zS + rowD(pt, r), 1.25 + rnd(i + 9) * 0.6])
    }
    for (let i = 0; i < 12; i++) {
      const r = Math.floor(2 + rnd(i + 40) * 14)
      spots.push([-28 + i * 5.2, rowY(pp, r) + 1.6, -RING.zN - rowD(pp, r), 1.1 + rnd(i + 70) * 0.6])
    }
    const g = new THREE.PlaneGeometry(1.7, 1.15, 10, 4).translate(0.85, 1.7, 0)
    const pole = new THREE.PlaneGeometry(0.05, 2.4).translate(0, 1.1, 0)
    const gp = g.toNonIndexed()
    const pp2 = pole.toNonIndexed()
    const pos = new Float32Array([...gp.attributes.position.array, ...pp2.attributes.position.array])
    const uv = new Float32Array([...gp.attributes.uv.array, ...new Float32Array(pp2.attributes.uv.array.length).fill(-1)])
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    geo.computeVertexNormals()
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
    const flag = flagTexture()
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = time
      sh.uniforms.uFlag = { value: flag }
      sh.vertexShader =
        'uniform float uTime; varying vec2 vFUv;\n' +
        sh.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vFUv = uv;
          float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z;
          // una bandera pegada a la cámara taparía la vista desde la butaca
          transformed *= step(16.0, distance(instanceMatrix[3].xyz, cameraPosition));
          if (uv.x >= 0.0) transformed.z += sin(uv.x * 7.0 - uTime * 6.0 + ph) * 0.2 * uv.x;
          float a = sin(uTime * 1.5 + ph) * 0.4;
          transformed.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * transformed.xy;`,
        )
      sh.fragmentShader = 'uniform sampler2D uFlag; varying vec2 vFUv;\n' + sh.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        diffuseColor.rgb = vFUv.x < 0.0 ? vec3(0.2) : texture2D(uFlag, vFUv).rgb * 0.75;`,
      )
    }
    const mesh = new THREE.InstancedMesh(geo, mat, spots.length)
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    spots.forEach(([x, y, z, s], i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(i + 3) * 0.8 - 0.4)
      mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s)))
    })
    mesh.frustumCulled = false
    mesh.raycast = () => undefined
    return { mesh }
  }, [])
  useFrame(() => {
    const s = useTicketStore.getState()
    mesh.visible = s.crowd && !(s.phase === 'stand' && (s.sectorId === 'popular' || s.sectorId === 'preferencial'))
  })
  return <primitive object={mesh} />
}

export function Field() {
  return (
    <group>
      <Pitch />
      <Players />
      <LedBoards />
      <Fascias />
      <Trapos />
      <Fences />
      <Tunnel />
      <Banners />
      <Staff />
      <PopularBoard />
      <Aprons />
      <Flags />
    </group>
  )
}
