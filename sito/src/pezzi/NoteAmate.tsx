import { useMemo } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import type { Profumo } from '../dati'
import { cambioNelTempo, esito, noteAmate, noteMalDiTesta, paroleRicorrenti, rivelata, type Prova } from '../logica'
import { ACCORDI, accordi } from '../accordi'
import { nomiParole } from './Parole'
import { adesso, cambiaProva, useStato } from '../memoria'
import { chiaveNota, elenco, miniNota, useDati } from '../contesto'
import { DOLCE } from './comuni'

export function useNoteAmate() {
  const c = useDati(), { prove } = useStato()
  // Le prove non ancora svelate non contano qui: mostrarle direbbe le note in anticipo.
  return useMemo(() => {
    const x = noteAmate(c, prove.filter(p => p.motivo === 'ricordo' || rivelata(p, adesso())), n => chiaveNota(n) ?? n)
    return { si: x.filter(n => n.v > .12 && (n.piace > 0 || n.amata)).slice(0, 8), no: x.filter(n => n.v < -.12 && !n.amata).reverse().slice(0, 5) }
  }, [c, prove])
}
/** Le conclusioni in parole semplici. */
export function CosaHoCapito() {
  const c = useDati(), { prove } = useStato(), { si } = useNoteAmate(), n = (k: string) => prove.filter(p => p.impressioni?.includes(k)).length
  const male = noteMalDiTesta(c, prove), dolci = si.filter(x => c.famiglie[c.note.find(y => y.nome === x.nome)?.fam ?? -1] === 'gourmand').slice(0, 2).map(x => x.nome)
  const visti = prove.filter(p => p.motivo === 'ricordo' || rivelata(p, adesso())), amati = [...new Map(visti.filter(p => esito(p) === 'piace').flatMap(p => { const q = c.per.get(p.profumo); return q ? [[q.gruppo, q] as const] : [] })).values()]
  const acc = ACCORDI.map(a => ({ a, chi: amati.filter(q => accordi(c, q).some(y => y.id === a.id)) })).filter(x => x.chi.length > 1).sort((x, y) => y.chi.length - x.chi.length).slice(0, 2)
  const belle = paroleRicorrenti(visti, 1).slice(0, 3), brutte = paroleRicorrenti(visti, -1).slice(0, 3), tempo = cambioNelTempo(visti)
  const righe = [
    ...acc.map(({ a, chi }) => `${chi.length} dei profumi che ti piacciono hanno lo stesso accordo, ${a.nome.toLowerCase()}: ${elenco(chi.slice(0, 4).map(q => q.nome))}.`),
    belle.length > 0 && `Quando un profumo ti piace, spesso lo trovi ${nomiParole(belle)}. Sono parole buone da dire in profumeria.`,
    brutte.length > 0 && `Quando non ti convince, spesso lo trovi ${nomiParole(brutte)}.`,
    tempo !== null && tempo <= -.5 && 'Spesso un profumo ti conquista subito e ti piace meno col passare delle ore. Prima di comprarlo, aspetta che arrivi il fondo.',
    tempo !== null && tempo >= .5 && 'Spesso un profumo ti piace di più dopo qualche ora: non scartarlo al primo spruzzo.',
    n('dolce') > 0 && (dolci.length ? `Ti piace la ${dolci[0]}, ma non quando il profumo è tutto dolce. Cerco profumi dove agrumi, legni o spezie la bilanciano.`.replace('la cocco', 'il cocco').replace('la caramello', 'il caramello') : 'I profumi troppo dolci ti stancano: te ne propongo di più bilanciati.'),
    n('aspro') > 0 && 'I profumi troppo aspri non fanno per te: ne cerco di più morbidi.',
    male.length > 0 && `Nei profumi che ti danno mal di testa ritornano: ${elenco(male.slice(0, 4).map(i => c.note[i].nome))}. Può essere un caso, ma te ne propongo meno.`,
    n('testa') === 1 && !male.length && 'Un profumo ti ha dato mal di testa. Con un secondo provo a capire quale nota hanno in comune.',
  ].filter(Boolean)
  return righe.length ? <section><h2 className="t3">Cosa ho capito di te</h2>{righe.map(r => <p key={r as string}>{r}</p>)}</section> : null
}
export function NoteAmate() {
  const { si, no } = useNoteAmate()
  return (
    <section><h2 className="t3">Le note che ti piacciono</h2>
      {si.length ? <><p className="tenue">Quelle che ritornano nei profumi che ami, o che hai scelto tu.</p>
        <div className="fiori amate">{si.map((n, i) => { const u = miniNota(n.nome); return (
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
      <div className="tocca">{p.tutte.map(i => { const n = c.note[i].nome, u = miniNota(n), on = amate.includes(n); return (
        <motion.button key={i} type="button" aria-pressed={on} className={on ? 'on' : ''} onClick={() => tocca(n)} whileTap={{ scale: .95 }}>{u ? <img src={u} alt="" loading="lazy" /> : <span className="vuota" />}<span className="piccolo-testo">{n}</span></motion.button>) })}</div>
    </section>
  )
}
