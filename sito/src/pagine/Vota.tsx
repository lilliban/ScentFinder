import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { DOPO, NOME_TAPPA, rivelata, tappaAperta, type Sento, type Voto } from '../logica'
import { adesso, cambiaProva, useStato } from '../memoria'
import { orario, urlFoto, useDati, useOra } from '../contesto'
import { Boccetta } from '../pezzi/Boccetta'
import { Ricordamelo } from '../pezzi/Promemoria'
import { ScegliParole } from '../pezzi/Parole'
import { Impressioni } from '../pezzi/Impressioni'
import { QuantoPiace, livello } from '../pezzi/QuantoPiace'
import { Bottone, DOLCE, FotoProfumo } from '../pezzi/comuni'

const SENTO: [Sento, string, number][] = [['si', 'Sì, bene', .95], ['appena', 'Appena', .28], ['no', 'Per niente', 0]]
/** Cosa c'e' da sentire in quel momento: la testa svanisce, poi esce il cuore, poi resta il fondo. */
const COSA_SENTI = { subito: 'Adesso parlano le note di testa: le prime ad arrivare e a svanire.', due: 'Le prime note sono svanite: ora senti il cuore del profumo.', sei: 'Resta quasi solo il fondo, quello che ti porti addosso fino a domani.' }
const DETTO = [['bene', 'Sì, bene'], ['male', 'Sì, male'], ['nessuno', 'No']] as const

export function Vota() {
  const { id } = useParams(), vai = useNavigate(), c = useDati(), ora = useOra()
  const pr = useStato().prove.find(x => x.id === id), p = pr && c.per.get(pr.profumo)
  const [aperta] = useState(() => pr ? tappaAperta(pr, adesso()) : null)
  const [piace, setPiace] = useState<number | null>(null), [sento, setSento] = useState<Sento | null>(null)
  const [detto, setDetto] = useState<'bene' | 'male' | 'nessuno' | null>(null), [testo, setTesto] = useState(''), [parole, setParole] = useState<string[]>([]), [passo, setPasso] = useState(0), [fine, setFine] = useState(false)
  if (!pr || !p) return <div className="pagina"><p>Questa prova non c'è più.</p><Link className="link" to="/voti">Torna ai voti</Link></div>
  if (!aperta && !fine) return (
    <div className="pagina"><p className="t3">{rivelata(pr, ora) ? 'Le note sono già svelate' : 'Non è ancora ora di votare'}</p>
      <Link className="link" to={rivelata(pr, ora) ? `/profumo/${encodeURIComponent(p.id)}` : '/voti'}>{rivelata(pr, ora) ? 'Apri la scheda' : 'Guarda quando tocca'}</Link></div>
  )
  const t = aperta!, chiedeSento = t !== 'subito', chiedeDetto = chiedeSento && pr.dove === 'pelle'
  const pronto = piace !== null && (!chiedeSento || sento !== null)
  const avanti = (n: number) => { setPasso(n); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const salva = async () => {
    const v: Voto = { piace: piace!, quando: adesso(), ...(parole.length && { parole }), ...(sento && { sento }), ...(detto && { commento: { tipo: detto, testo: detto === 'nessuno' ? '' : testo.trim() } }) }
    setFine(true); window.scrollTo({ top: 0 }); await cambiaProva(pr.id, x => ({ ...x, voti: { ...x.voti, [t]: v } }))
  }
  const dopo = t === 'subito' ? pr.inizio + DOPO.due : t === 'due' ? pr.inizio + DOPO.sei : null
  return (
    <div className="pagina vota">
      <div className="testa"><FotoProfumo p={p} /><div><h1 className="t1">{p.nome}</h1><p className="tenue">{p.marca}, {pr.dove === 'pelle' ? 'sulla pelle' : 'sul cartoncino'}</p><p className="medio">{NOME_TAPPA[t]}</p></div></div>
      {!fine && passo === 0 && <p className="tenue momento">{COSA_SENTI[t]}</p>}
      <AnimatePresence mode="wait">
        {fine ? (
          <motion.div key="fine" className="fatto" role="status" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Boccetta livello={livello(piace!)} larga={104} onda durata={1.3} />
            <p className="t3">Voto salvato</p>
            <p className="tenue">{dopo ? `Riprova a sentirlo alle ${orario(dopo)}.` : 'Domani alle 9:00 scopri i suoi ingredienti.'}</p>
            <Impressioni prova={pr} />
            {dopo && <Ricordamelo prova={pr} p={p} />}
            <Bottone pieno onClick={() => vai('/voti')}>Vai ai voti</Bottone>
          </motion.div>
        ) : passo === 0 ? (
          <motion.div key="uno" className="domande" exit={{ opacity: 0, x: -30 }} transition={{ duration: .25 }}>
            <QuantoPiace titolo={t === 'subito' ? 'Quanto ti piace?' : 'Quanto ti piace adesso?'} valore={piace} cambia={setPiace} />
            {chiedeSento && <fieldset><legend className="t3">Lo senti ancora?</legend>
              <div className="scie">{SENTO.map(([k, n, o]) => <label key={k} className={sento === k ? 'on' : ''}><input type="radio" name="sento" checked={sento === k} onChange={() => setSento(k)} />
                <span className="scia">{o > 0 && <motion.i style={{ opacity: o }} animate={sento === k ? { scale: [1, 1.5, 1.2] } : { scale: 1 }} transition={{ duration: 1.1, ease: DOLCE }} />}</span>{n}</label>)}</div></fieldset>}
            <Bottone pieno disabled={!pronto} onClick={() => avanti(1)}>Avanti</Bottone>
          </motion.div>
        ) : passo === 1 ? (
          <motion.div key="parole" className="domande" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: .3 }}>
            <fieldset><legend className="t3">Che cosa senti?</legend><p className="tenue">Scegli al massimo tre parole. Domani ti dico da dove vengono.</p>
              <ScegliParole valore={parole} cambia={setParole} /></fieldset>
            <Bottone pieno onClick={() => chiedeDetto ? avanti(2) : salva()}>{parole.length ? chiedeDetto ? 'Avanti' : 'Salva il voto' : chiedeDetto ? 'Non saprei, vai avanti' : 'Non saprei, salva il voto'}</Bottone>
            <button className="link" onClick={() => avanti(0)}>Torna indietro</button>
          </motion.div>
        ) : (
          <motion.div key="due" className="domande" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: .3 }}>
            <fieldset><legend className="t3">Qualcuno ti ha detto qualcosa?</legend>
              <div className="tre">{DETTO.map(([k, n]) => <Bottone key={k} piccolo pieno={detto === k} premuto={detto === k} onClick={() => setDetto(k)}>{n}</Bottone>)}</div>
              {detto && detto !== 'nessuno' && <motion.input className="campo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} value={testo} onChange={e => setTesto(e.target.value)} maxLength={160} placeholder="Che cosa ti hanno detto?" aria-label="Che cosa ti hanno detto?" />}
            </fieldset>
            <div className="coperte" aria-hidden="true">{['agrumi', 'rosa', 'lavanda'].map(k => <img key={k} src={urlFoto(k)} alt="" />)}</div>
            <p className="tenue centro">Domani alle 9:00 scopri i suoi ingredienti.</p>
            <Bottone pieno disabled={!detto} onClick={salva}>Salva il voto</Bottone>
            <button className="link" onClick={() => avanti(1)}>Torna indietro</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
