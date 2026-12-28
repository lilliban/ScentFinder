import { AnimatePresence, motion } from 'motion/react'
import { Boccetta } from './Boccetta'
import { Bottone } from './comuni'

export const PIACE = ['Niente', 'Poco', 'Così così', 'Molto', 'Lo adoro']
const LIVELLI = [0, .27, .47, .7, .97]
export const livello = (v: number) => { const i = Math.floor(v) - 1, r = v % 1; return LIVELLI[i] + r * ((LIVELLI[i + 1] ?? 1) - LIVELLI[i]) }
export const nomePiace = (v: number) => PIACE[Math.floor(v) - 1] + (v % 1 ? ' e mezzo' : '')
export const cifra = (v: number) => v.toLocaleString('it')
/** Cinque boccette sempre piu' piene, con il mezzo punto. */
export function QuantoPiace({ titolo, valore, cambia }: { titolo: string; valore: number | null; cambia: (v: number) => void }) {
  const base = valore ? Math.floor(valore) : null, mezzo = !!valore && valore % 1 > 0
  return (
    <fieldset><legend className="t3">{titolo}</legend>
      <div className="cinque">{PIACE.map((n, i) => { const on = base === i + 1; return (
        <label key={n} className={on ? 'on' : ''}><input type="radio" name="piace" checked={on} onChange={() => cambia(i + 1)} />
          <motion.span animate={{ scale: on ? 1.12 : 1 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }}><Boccetta livello={on ? livello(valore!) : LIVELLI[i]} larga={46} tenue={!on} tratto={5} /></motion.span>{n}</label>) })}</div>
      <AnimatePresence>{base && base < 5 && <motion.div className="mezzo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><Bottone piccolo pieno={mezzo} premuto={mezzo} onClick={() => cambia(mezzo ? base : base + .5)}>Mezzo punto in più</Bottone></motion.div>}</AnimatePresence></fieldset>
  )
}
