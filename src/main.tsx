import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { preloadAssets } from './three/textures'
import './index.css'

preloadAssets().finally(() =>
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  ),
)

// solo en desarrollo: acceso al estado para pruebas
if (import.meta.env.DEV) {
  import('./store/useTicketStore').then((m) => ((window as unknown as Record<string, unknown>).__store = m.useTicketStore))
}
