import type { CSSProperties } from 'react'
import type { Misura } from '../dati'

/** Riquadro 4:5. Ogni boccetta riempie lo stesso spazio e poggia sulla stessa linea, qualunque fosse la foto di partenza. */
export const ALTO = 1.25, PIENO_L = .84, PIENO_A = .88, BASE = .97
export function posa([x0, y0, x1, y1, a, fondo, taglia]: Misura): CSSProperties {
  const l = (x1 - x0) / 1000, h = (y1 - y0) / 1000, prop = a / 1000   // l, h: quanto occupa la boccetta nella foto
  const s = Math.min(PIENO_L / l, ALTO * PIENO_A * prop / h)          // larghezza della foto, in larghezze del riquadro
  return {
    width: s * 100 + '%', left: (.5 - s * (x0 + x1) / 2000) * 100 + '%', top: (BASE - s / prop / ALTO * y1 / 1000) * 100 + '%',
    // Gli sfondi grigio chiarissimo diventano bianchi.
    ...(fondo > 215 && fondo < 255 && { filter: `brightness(${(255 / fondo).toFixed(3)})` }),
    ...(taglia && { clipPath: `inset(${y0 / 10}% ${100 - x1 / 10}% ${100 - y1 / 10}% ${x0 / 10}%)` }),
  }
}
/** Di quanti pixel serve la foto perche' la boccetta resti nitida in un riquadro largo `riquadro`. */
export const larghezza = (m: Misura | null | undefined, riquadro: number) => { const w = m ? riquadro * parseFloat(posa(m).width as string) / 100 : riquadro; return Math.min(1400, Math.ceil(w / 100) * 100) }
