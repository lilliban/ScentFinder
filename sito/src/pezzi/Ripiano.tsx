import { useMemo } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import type { Profumo } from '../dati'
import { daRiascoltare, giudizio, type Prova } from '../logica'
import { useDati } from '../contesto'
import { useStato } from '../memoria'
import { Boccetta } from './Boccetta'
import { FotoProfumo } from './comuni'

export interface Mio { prova: Prova; p: Profumo }
export function useMiei(): Mio[] {
  const c = useDati(), { prove } = useStato()
  return useMemo(() => prove.filter(x => x.mio).flatMap(prova => { const p = c.per.get(prova.profumo); return p ? [{ prova, p }] : [] }).reverse(), [c, prove])
}
export function useRicordi(): Mio[] {
  const c = useDati(), { prove } = useStato()
  return useMemo(() => daRiascoltare(c, prove).map(prova => ({ prova, p: c.per.get(prova.profumo)! })).reverse(), [c, prove])
}
/** La mensola con le boccette che hai in casa. */
export function Ripiano({ miei }: { miei: Mio[] }) {
  if (!miei.length) return <div className="ripiano vuoto" aria-hidden="true">{[0, 1, 2].map(i => <Boccetta key={i} livello={0} larga={44} tenue tratto={4} />)}</div>
  return (
    <ul className="ripiano">
      <AnimatePresence initial={false}>{miei.map(({ prova, p }) => (
        <motion.li key={prova.id} layout initial={{ opacity: 0, y: -46 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: .8 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
          <Link to={`/miei/${encodeURIComponent(p.id)}`} aria-label={`${p.nome}, cambia o togli`}><FotoProfumo p={p} /><span className="piccolo-testo">{p.nome}</span>{giudizio(prova) === null && <span className="piccolo-testo medio">da votare</span>}</Link>
        </motion.li>))}</AnimatePresence>
    </ul>
  )
}
