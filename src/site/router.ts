import { useSyncExternalStore } from 'react'

/** Rutas por hash: funcionan en cualquier hosting estático, sin configuración de servidor. */
const read = () => window.location.hash.replace(/^#\/?/, '')
const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

export function useRoute(): string[] {
  const h = useSyncExternalStore(subscribe, read)
  return h.split('/').filter(Boolean).map(decodeURIComponent)
}
export const go = (path: string) => {
  window.location.hash = '/' + path.replace(/^\/+/, '')
}
