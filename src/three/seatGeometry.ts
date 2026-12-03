import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

function box(w: number, h: number, d: number, x: number, y: number, z: number, rx = 0) {
  const g = new THREE.BoxGeometry(w, h, d)
  if (rx) g.rotateX(rx)
  g.translate(x, y, z)
  return g
}

/** Butaca plástica estándar. Mira hacia +Z local. */
export function standardSeat(width = 0.5) {
  const w = width * 0.86
  return mergeGeometries([
    box(0.08, 0.36, 0.24, 0, 0.18, -0.02), // pie
    box(w, 0.07, 0.4, 0, 0.42, 0.02), // asiento
    box(w, 0.44, 0.06, 0, 0.68, -0.19, -0.16), // respaldo
  ])!
}

/** Butaca acolchada premium (Súper Celeste / palcos). */
export function premiumSeat(width = 0.62) {
  const w = width * 0.82
  return mergeGeometries([
    box(w, 0.16, 0.5, 0, 0.38, 0.03), // almohadón
    box(w, 0.62, 0.14, 0, 0.74, -0.23, -0.12), // respaldo
    box(0.07, 0.3, 0.5, -w / 2 - 0.02, 0.55, 0.02), // apoyabrazos
    box(0.07, 0.3, 0.5, w / 2 + 0.02, 0.55, 0.02),
    box(w * 0.9, 0.3, 0.4, 0, 0.15, 0), // base
  ])!
}
