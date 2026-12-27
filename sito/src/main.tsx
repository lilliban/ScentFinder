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
