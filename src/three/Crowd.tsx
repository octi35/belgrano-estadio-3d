import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Sector } from '../data/stadium'
import { eventKey, occupancy, seatsOf, useTicketStore } from '../store/useTicketStore'
import { layoutSeats } from './ring'
import { dayUniform, time } from './mood'

/** Persona mínima: torso con hombros + cabeza (unos 45 triángulos). aHead distingue la piel de la ropa. */
function personGeometry() {
  const pts = [[0.07, 1.36], [0.23, 1.22], [0.22, 0.85], [0.17, 0.28]].map(([x, y]) => new THREE.Vector2(x, y))
  const body = new THREE.LatheGeometry(pts.reverse(), 6).scale(1.05, 1, 0.72)
  // cabeza redondeada: normales radiales aunque tenga pocas caras
  const head = new THREE.IcosahedronGeometry(0.145, 0)
  const n = head.attributes.position.clone()
  head.setAttribute('normal', n)
  head.normalizeNormals()
  head.scale(0.92, 1.12, 0.98).translate(0, 1.52, 0)
  const plain = [body.toNonIndexed(), head].map((g, k) => {
    g.deleteAttribute('uv')
    g.setAttribute('aHead', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1))
    return g
  })
  return mergeGeometries(plain)!
}
const PERSON = personGeometry()

const PALETTE: [string, number][] = [
  ['#1191d6', 24],
  ['#6cc5e8', 9],
  ['#2a86c4', 8],
  ['#1b5fa0', 6],
  ['#12161e', 19],
  ['#2a3441', 10],
  ['#e9eef2', 12],
  ['#8e98a4', 5],
  ['#a89a86', 3],
  ['#8a2f28', 2],
  ['#c8a35a', 1],
  ['#4a5a3a', 1],
]
const BAG = PALETTE.flatMap(([c, n]) => Array.from({ length: n }, () => new THREE.Color(c)))

interface Uniforms {
  uShow: { value: number }
  uTint: { value: number }
  uJump: { value: number }
}

function crowdMaterial(u: Uniforms) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, { uTime: time, uDay: dayUniform })
    sh.vertexShader =
      'attribute float aHead;\nvarying vec3 vLP; varying float vHeadF;\nuniform float uShow; uniform float uTime; uniform float uJump;\n' +
      sh.vertexShader
        .replace(
          '#include <color_vertex>',
          `#include <color_vertex>
          float h01 = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
          vec3 skin = mix(vec3(0.16, 0.075, 0.04), vec3(0.45, 0.24, 0.15), h01);
          // pelo: se ve oscuro desde arriba
          skin = mix(skin, vec3(0.02, 0.014, 0.01), step(1.55, position.y) * step(0.15, h01));
          vColor = mix(vColor * mix(0.3, 1.0, smoothstep(0.35, 1.15, position.y)), skin, aHead);`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vLP = position; vHeadF = aHead;
          vec3 ip = instanceMatrix[3].xyz;
          float ph = fract(sin(dot(ip.xz, vec2(39.346, 11.135))) * 24634.6345);
          transformed.y += uJump * step(0.25, ph) * abs(sin(uTime * 4.6 + ph * 0.9 + ip.x * 0.04));
          transformed.x += (1.0 - step(0.6, ph)) * sin(uTime * 1.3 + ph * 30.0) * 0.05;
          // nadie tapa la cámara en la vista desde la butaca
          transformed *= uShow * step(2.4, distance(ip + vec3(0.0, 1.0, 0.0), cameraPosition));`,
        )
    sh.fragmentShader =
      'uniform float uTint; uniform float uDay; varying vec3 vLP; varying float vHeadF;\n' +
      sh.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // camiseta: solo sobre las prendas celestes, en el frente
        float isCel = step(0.12, diffuseColor.b - diffuseColor.r) * (1.0 - step(0.5, vHeadF));
        if (isCel > 0.5 && vLP.z > 0.05) {
          vec2 p = vLP.xy - vec2(0.0, 0.93);
          float r = length(p);
          float mac = step(0.0, p.y) * max(step(abs(r - 0.085), 0.014), step(abs(r - 0.05), 0.01)) + step(r, 0.024);
          mac = max(mac, step(abs(p.x), 0.12) * step(abs(p.y + 0.055), 0.022));
          mac = max(mac, step(vLP.y, 1.36) * step(1.2, vLP.y - abs(vLP.x) * 0.9) * step(abs(vLP.x), 0.11) * 0.0);
          float umb = step(abs(vLP.x + 0.09) + abs(vLP.y - 1.1) * 2.0, 0.035);
          float esc = step(length(vLP.xy - vec2(0.09, 1.1)), 0.033);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.01, 0.012, 0.016), clamp(mac + umb, 0.0, 1.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.85), esc);
        }
        if (isCel > 0.5 && vLP.y > 1.29) diffuseColor.rgb *= 0.12;`,
      ).replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance += mix(vColor * mix(0.1, 0.12, uDay), vec3(0.16, 0.48, 0.66), uTint);',
      )
  }
  return m
}

const noRay = () => undefined

/** Lugares de un sector (en las gradas sin butacas, la gente de pie ocupa cada fila). */
const spotsCache: Record<string, ReturnType<typeof layoutSeats>> = {}
function spotsOf(sector: Sector) {
  if (sector.seating === 'numbered') return seatsOf(sector.id)
  return (spotsCache[sector.id] ??= layoutSeats(sector))
}

export function Crowd({ sector }: { sector: Sector }) {
  const mode = useTicketStore((s) => s.mode)
  const matchId = useTicketStore((s) => s.matchId)
  const numbered = sector.seating === 'numbered'
  const key = numbered ? eventKey(mode, matchId) : 'all'
  const standing = sector.id === 'popular' || sector.id === 'preferencial'

  const { mesh, u } = useMemo(() => {
    const u: Uniforms = { uShow: { value: 1 }, uTint: { value: 0 }, uJump: { value: sector.id === 'popular' ? 0.22 : standing ? 0.1 : 0 } }
    const occ = numbered ? occupancy(sector.id, key) : null
    let seed = sector.id.length * 7919 + 13
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const spots = spotsOf(sector).filter((_, i) => (occ ? occ[i] === 1 : rnd() < 0.955))
    const mesh = new THREE.InstancedMesh(PERSON, crowdMaterial(u), spots.length)
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const up = new THREE.Vector3(0, 1, 0)
    const p = new THREE.Vector3()
    const sc = new THREE.Vector3()
    spots.forEach((s, i) => {
      const j = standing ? 0.24 : 0.07
      q.setFromAxisAngle(up, s.yaw + (rnd() - 0.5) * 0.7)
      p.set(s.x + (rnd() - 0.5) * j, s.y, s.z + (rnd() - 0.5) * j)
      const h = (standing ? 1.0 : sector.id === 'palcos' ? 0.7 : 0.82) * (0.92 + rnd() * 0.16)
      sc.set(1 + rnd() * 0.15, h, 1.25 + rnd() * 0.4)
      mesh.setMatrixAt(i, m.compose(p, q, sc))
      mesh.setColorAt(i, BAG[Math.floor(rnd() * BAG.length)])
    })
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    mesh.raycast = noRay
    return { mesh, u }
  }, [sector, key, numbered, standing])

  useEffect(
    () => () => {
      mesh.dispose()
      ;(mesh.material as THREE.Material).dispose()
    },
    [mesh],
  )

  useFrame((_, dt) => {
    const s = useTicketStore.getState()
    const mine = s.sectorId === sector.id
    // al elegir un sector el público se retira para dejar ver las butacas y la disponibilidad
    const show = !s.crowd || (s.phase === 'stand' && (mine || (s.sectorId === 'palcos' && sector.id === 'cuellarbaja'))) ? 0 : 1
    const k = Math.min(1, dt * 5)
    u.uShow.value += (show - u.uShow.value) * k
    mesh.visible = u.uShow.value > 0.02
    u.uTint.value += ((s.hovered === sector.id && !mine ? 0.42 : 0) - u.uTint.value) * Math.min(1, dt * 10)
  })

  return <primitive object={mesh} />
}
