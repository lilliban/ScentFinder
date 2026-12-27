import { motion } from 'motion/react'
import type { Voto } from '../logica'
import { Boccetta } from './Boccetta'

export const PIACE = ['Niente', 'Poco', 'Così così', 'Molto', 'Lo adoro']
export const LIVELLI = [0, .27, .47, .7, .97]
/** Cinque boccette sempre piu' piene. */
export function QuantoPiace({ titolo, valore, cambia }: { titolo: string; valore: Voto['piace'] | null; cambia: (v: Voto['piace']) => void }) {
  return (
    <fieldset><legend className="t3">{titolo}</legend>
      <div className="cinque">{PIACE.map((n, i) => { const on = valore === i + 1; return (
        <label key={n} className={on ? 'on' : ''}><input type="radio" name="piace" checked={on} onChange={() => cambia((i + 1) as Voto['piace'])} />
          <motion.span animate={{ scale: on ? 1.12 : 1 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }}><Boccetta livello={LIVELLI[i]} larga={46} tenue={!on} tratto={5} /></motion.span>{n}</label>) })}</div></fieldset>
  )
}
