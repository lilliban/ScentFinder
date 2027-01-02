import '@fontsource/belleza'
import '@fontsource-variable/jost'
import './stile.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import { MotionConfig } from 'motion/react'
import { App } from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <HashRouter><App /></HashRouter>
    </MotionConfig>
  </StrictMode>,
)

// La copia per usarlo senza rete pesa quasi 4 MB: alla prima visita aspetta, cosi' le foto sullo schermo arrivano prima.
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => {
  setTimeout(() => navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {}), navigator.serviceWorker.controller ? 0 : 8000)
})
