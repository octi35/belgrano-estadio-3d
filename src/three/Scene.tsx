import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { CameraControls, PerformanceMonitor } from '@react-three/drei'
import { EffectComposer, Bloom, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import CameraControlsImpl from 'camera-controls'
import { RING, SECTOR_BY_ID } from '../data/stadium'
import { seatsOf, useTicketStore } from '../store/useTicketStore'
import { Stands } from './Stands'
import { Dressing } from './Dressing'
import { Atmosphere } from './Atmosphere'
import { sectorAnchor } from './ring'

const ACTION = CameraControlsImpl.ACTION

function CameraRig({ interactive }: { interactive: boolean }) {
  const ref = useRef<CameraControls>(null)
  const storeView = useTicketStore((s) => s.view)
  // la portada del sitio siempre muestra la aérea
  const view = interactive ? storeView : 'aerea'
  const phase = useTicketStore((s) => s.phase)
  const sectorId = useTicketStore((s) => s.sectorId)
  const viewSeat = useTicketStore((s) => s.viewSeat)
  const street = useTicketStore((s) => s.street)
  const { size, camera, scene } = useThree()
  const narrow = size.width / size.height < 1

  // pantallas angostas (celular): campo de visión más amplio en lugar de alejar la cámara
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    cam.fov = narrow ? 56 : 38
    cam.near = phase === 'overview' ? 2 : 0.3 // más precisión de profundidad en la vista aérea
    cam.updateProjectionMatrix()
  }, [camera, narrow, phase])

  useEffect(() => {
    const c = ref.current
    if (!c) return
    c.smoothTime = 0.75
    if (import.meta.env.DEV) Object.assign(window, { __cam: c, __scene: scene })
    c.draggingSmoothTime = 0.12
    c.minDistance = 0.1
    c.maxDistance = 420
    const fp = phase === 'seat'
    c.azimuthRotateSpeed = fp ? -0.3 : 0.6
    c.polarRotateSpeed = fp ? -0.3 : 0.6
    c.mouseButtons.wheel = fp ? ACTION.NONE : ACTION.DOLLY
    c.mouseButtons.right = fp ? ACTION.NONE : ACTION.TRUCK
    c.touches.two = fp ? ACTION.NONE : ACTION.TOUCH_DOLLY
    c.touches.three = fp ? ACTION.NONE : ACTION.TOUCH_TRUCK
    c.maxPolarAngle = fp ? Math.PI * 0.62 : Math.PI * 0.5
    c.minPolarAngle = fp ? Math.PI * 0.25 : 0.05

    c.normalizeRotations() // volver siempre por el camino corto

    const tanHalf = Math.tan(((narrow ? 56 : 38) * Math.PI) / 360)
    /** Corre el encuadre para que no lo tape el panel (izquierda en escritorio, abajo en celular). */
    const frame = (dist: number) => {
      if (phase === 'seat') return c.setFocalOffset(0, 0, 0, true)
      if (narrow) return c.setFocalOffset(0, 0.46 * dist * tanHalf, 0, true)
      if (size.width >= 768) return c.setFocalOffset(-0.13 * dist, 0, 0, true)
      return c.setFocalOffset(0, 0, 0, true)
    }

    if (phase === 'overview' || !sectorId) {
      const k = narrow ? 1.6 : 1
      // al tocar una calle, la cámara va hacia el lado del estadio que da a ella
      const sv: Record<string, [number, number, number, number, number, number]> = {
        'Doctor Arturo Orgaz': [-178, 84, 64, -44, 2, 2],
        Hualfin: [206, 82, 74, 70, 2, 2],
        'La Rioja': [-26, 84, 226, 4, 2, 84],
        'La Tablada': [44, 92, -232, 4, 2, -84],
        'Humberto Primo': [-196, 110, 40, -50, 0, 0],
      }
      const v = street ? sv[street] : undefined
      if (v) {
        // centrado entre el panel (izquierda) y la ficha de la calle (derecha)
        if (narrow) frame(Math.hypot(v[0] - v[3], v[1] - v[4], v[2] - v[5]))
        else c.setFocalOffset(0, 0, 0, true)
        c.setLookAt(...v, true)
        return
      }
      if (phase === 'overview' && view !== 'aerea') {
        // TV: cámara principal de transmisión, en lo alto de Heredia
        // tribuna: un hincha en la Popular, detrás del arco
        // cancha: a la altura del banderín del córner, como un jugador
        const views: Record<string, [number, number, number, number, number, number]> = {
          tv: [-41, 24, 3, 12, 0, 0],
          tribuna: [6, 8.9, -80.5, 0, 1.5, 4],
          cancha: [-31, 1.75, 50, 2, 1.4, 6],
        }
        const v = views[view]
        if (view === 'tv') frame(Math.hypot(v[0] - v[3], v[1] - v[4], v[2] - v[5]))
        else c.setFocalOffset(0, 0, 0, true)
        c.setLookAt(...v, true)
        return
      }
      // ángulo de las fotos aéreas: desde el sudoeste, con la ciudad y el río detrás
      frame(178 * k)
      c.setLookAt(-38 * k, 76 * k, 160 * k, 4, 0, 0, true)
      return
    }
    const sector = SECTOR_BY_ID[sectorId]
    const a = sectorAnchor(sector)
    const inX = -a.nx
    const inZ = -a.nz
    if (phase === 'seat') {
      let ex = a.x, ey = a.y, ez = a.z
      if (viewSeat !== null && sector.seating === 'numbered') {
        const s = seatsOf(sectorId)[viewSeat]
        ex = s.x; ey = s.y; ez = s.z
      }
      frame(0)
      ey += sector.render === 'terrace' ? 1.62 : 1.3 // altura de los ojos (de pie / sentado)
      ex += inX * 0.15
      ez += inZ * 0.15
      // mirar al centro de la cancha, apenas hacia abajo para ver las butacas de adelante
      const dir = new THREE.Vector3(-ex, -2.5 - ey * 0.35, -ez).normalize()
      c.setLookAt(ex, ey, ez, ex + dir.x * 0.3, ey + dir.y * 0.3, ez + dir.z * 0.3, true)
      return
    }
    // vista de tribuna: de frente, a la altura del campo (como en el video)
    const close = sector.seating === 'numbered'
    let dist = close ? (sectorId === 'palcos' ? 13 : 26) : sectorId.startsWith('cuellar') ? 70 : 58
    // nunca salir de la cancha (si no, la cámara queda dentro de la tribuna de enfrente)
    const dAnchor = Math.hypot(a.x, a.z) - (Math.abs(a.nx) > 0.5 ? RING.hx : a.nz > 0 ? RING.zS : RING.zN)
    const maxDist = (Math.abs(a.nx) > 0.5 ? 2 * RING.hx : RING.zN + RING.zS) + dAnchor - 8
    dist = Math.min(dist, maxDist)
    const camY = close ? (sectorId === 'palcos' ? a.y + 1.1 : a.y + 3) : 7
    const tY = close ? (sectorId === 'palcos' ? a.y + 0.6 : a.y) : a.y * 0.75 + 2
    frame(dist)
    c.setLookAt(a.x + inX * dist, camY, a.z + inZ * dist, a.x, tY, a.z, true)
  }, [phase, sectorId, viewSeat, narrow, size.width, street, view])

  // vaivén lento en la vista general: arranca cuando la cámara ya llegó y se corta si el usuario la mueve
  const drift = useRef({ t: 0, on: true })
  useEffect(() => {
    drift.current = { t: 0, on: true }
  }, [phase, narrow, size.width, street, view])
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const stop = () => (drift.current.on = false)
    c.addEventListener('controlstart', stop)
    return () => c.removeEventListener('controlstart', stop)
  }, [])
  useFrame((_, dt) => {
    const c = ref.current
    const d = drift.current
    // solo orbita en las vistas altas (en la tribuna o la cancha atravesaría estructuras)
    if (!c || phase !== 'overview' || !d.on || street || view === 'tribuna' || view === 'cancha') return
    d.t += dt
    const t = d.t - 4.5
    if (t > 0) c.azimuthAngle += dt * 0.022 * Math.cos(t * 0.1) * Math.min(1, t / 3)
  })

  return <CameraControls ref={ref} makeDefault />
}

export function Scene({ active = true, interactive = true }: { active?: boolean; interactive?: boolean }) {
  const setHover = useTicketStore((s) => s.setHover)
  // en equipos más lentos baja la resolución en vez de perder fluidez
  const [dpr, setDpr] = useState(Math.min(window.devicePixelRatio, 1.6))
  return (
    <Canvas
      shadows
      frameloop={active ? 'always' : 'never'}
      style={{ pointerEvents: interactive ? 'auto' : 'none' }}
      dpr={dpr}
      camera={{ position: [-150, 190, 330], fov: 38, near: 0.3, far: 3200 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onPointerMissed={() => {
        setHover(null)
        useTicketStore.getState().setStreet(null)
      }}
    >
      <PerformanceMonitor flipflops={3} bounds={() => [26, 50]} onDecline={() => setDpr((d) => Math.max(1, d - 0.3))} />
      <Atmosphere />
      <CameraRig interactive={interactive} />
      <Stands />
      <Dressing />
      <EffectComposer multisampling={0}>
        <N8AO halfRes aoRadius={2.6} distanceFalloff={1} intensity={1.6} quality="medium" />
        <Bloom mipmapBlur luminanceThreshold={0.95} luminanceSmoothing={0.25} intensity={0.7} radius={0.72} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette eskil={false} offset={0.22} darkness={0.5} />
        <SMAA />
      </EffectComposer>
    </Canvas>
  )
}
