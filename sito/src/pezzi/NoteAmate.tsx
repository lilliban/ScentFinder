import { useMemo } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import type { Profumo } from '../dati'
import { noteAmate, rivelata, type Prova } from '../logica'
import { adesso, cambiaProva, useStato } from '../memoria'
import { chiaveNota, elenco, fotoNota, useDati } from '../contesto'
import { DOLCE } from './comuni'

export function useNoteAmate() {
  const c = useDati(), { prove } = useStato()
  // Le prove non ancora svelate non contano qui: mostrarle direbbe le note in anticipo.
  return useMemo(() => {
    const x = noteAmate(c, prove.filter(p => p.motivo === 'ricordo' || rivelata(p, adesso())), n => chiaveNota(n) ?? n)
    return { si: x.filter(n => n.v > .12 && (n.piace > 0 || n.amata)).slice(0, 8), no: x.filter(n => n.v < -.12 && !n.amata).reverse().slice(0, 5) }
  }, [c, prove])
}
export function NoteAmate() {
  const { si, no } = useNoteAmate()
  return (
    <section><h2 className="t3">Le note che ti piacciono</h2>
      {si.length ? <><p className="tenue">Quelle che ritornano nei profumi che ami, o che hai scelto tu.</p>
        <div className="fiori amate">{si.map((n, i) => { const u = fotoNota(n.nome); return (
          <motion.div key={n.nome} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .06, duration: .5, ease: DOLCE }}><Link to={`/erbario/${encodeURIComponent(n.nome)}`}>{u ? <img src={u} alt="" /> : <span className="vuota" />}<span className="nota-t">{n.nome}</span>
            <span className="piccolo-testo tenue">{n.piace ? n.su === 1 ? 'l’hai scelta tu' : `${n.piace} ${n.piace === 1 ? 'piaciuto' : 'piaciuti'} su ${n.su}` : 'l’hai scelta tu'}</span></Link></motion.div>) })}</div></>
        : <p className="tenue">Compaiono dopo almeno due profumi votati. Per arrivarci prima, apri un tuo profumo e tocca le note che ti piacciono.</p>}
      {no.length > 0 && <p>Ti convincono meno: {elenco(no.map(n => n.nome))}.</p>}
    </section>
  )
}
/** Nella scheda: tocchi cio' che ti piace di questo profumo. E' il segnale piu' chiaro che abbiamo. */
export function CosaTiPiace({ p, prova }: { p: Profumo; prova: Prova }) {
  const c = useDati(), amate = prova.amate ?? []
  const tocca = (n: string) => cambiaProva(prova.id, x => ({ ...x, amate: x.amate?.includes(n) ? x.amate.filter(y => y !== n) : [...(x.amate ?? []), n] }))
  return (
    <section><h2 className="t3">Cosa ti piace di questo profumo?</h2><p className="tenue">Tocca le note che ami. Le cerco negli altri profumi da proporti.</p>
      <div className="tocca">{p.tutte.map(i => { const n = c.note[i].nome, u = fotoNota(n), on = amate.includes(n); return (
        <motion.button key={i} type="button" aria-pressed={on} className={on ? 'on' : ''} onClick={() => tocca(n)} whileTap={{ scale: .95 }}>{u ? <img src={u} alt="" loading="lazy" /> : <span className="vuota" />}<span className="piccolo-testo">{n}</span></motion.button>) })}</div>
    </section>
  )
}
