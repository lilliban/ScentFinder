import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { motion } from 'motion/react'
import { caricaAltri, cerca, estrai, type Altri, type Riga, type Trovabile } from '../dati'
import { cambia, cambiaProva, mettiMio, iniziaProva, mettiProvato, mettiRicordo, togliMio, useStato } from '../memoria'
import { useDati } from '../contesto'
import { rivelata } from '../logica'
import { adesso } from '../memoria'
import { QuantoPiace } from '../pezzi/QuantoPiace'
import { Ripiano, useMiei, useRicordi } from '../pezzi/Ripiano'
import { Bottone, DOLCE, FotoProfumo, ScattaFoto } from '../pezzi/comuni'

type Come = 'casa' | 'adesso' | 'bene' | 'vago'
const COME: [Come, string][] = [['casa', 'Ce l’ho in casa'], ['adesso', 'Lo sto annusando adesso'], ['bene', 'L’ho annusato e lo ricordo bene'], ['vago', 'L’ho annusato, ricordo vago']]
type Voce = Trovabile & { riga?: Riga }

/** I profumi che hai gia' in casa. Al primo accesso e' la prima schermata. */
export function Miei({ primo = false }: { primo?: boolean }) {
  const c = useDati(), vai = useNavigate(), miei = useMiei(), ricordi = useRicordi(), { prove } = useStato()
  const [param] = useSearchParams(), [testo, setTesto] = useState(() => param.get('cerca') ?? ''), [altri, setAltri] = useState<Altri | null>(null), [senzaRete, setSenzaRete] = useState(false), [scelto, setScelto] = useState<Voce | null>(null)
  const q = useDeferredValue(testo.trim()), attivo = testo.trim().length > 1
  useEffect(() => { if (attivo && !altri) caricaAltri().then(a => { setAltri(a); setSenzaRete(false) }).catch(() => setSenzaRete(true)) }, [attivo, altri, testo])
  const tutti = useMemo<Voce[]>(() => [...c.profumi, ...(altri?.profumi ?? []).filter(r => !c.per.has(r[0])).map(r => ({ id: r[0], nome: r[1], marca: r[2], gruppo: r[8], negozi: r[9], riga: r }))], [c, altri])
  const gia = useMemo(() => new Set(miei.map(m => m.p.gruppo)), [miei])
  const diffusi = useMemo(() => { const v = new Set<string>(); return [...c.profumi].sort((a, b) => b.negozi - a.negozi).filter(p => !v.has(p.gruppo) && v.add(p.gruppo)).slice(0, 24) }, [c])
  const voci: Voce[] = q.length > 1 ? cerca(tutti, q, 18) : diffusi.filter(p => !gia.has(p.gruppo)).slice(0, 9)
  const fine = async () => { await cambia(s => ({ ...s, benvenuto: true })); vai(miei.length || ricordi.length ? '/gusto' : '/') }

  if (scelto) return <Voto1 voce={scelto} altri={altri} chiudi={fatto => { setScelto(null); if (fatto) setTesto(''); window.scrollTo(0, 0) }} />
  return (
    <div className={'pagina larga aggiungi' + (primo ? ' primo' : '')}>
      <header><h1 className="t2">{primo ? 'Quali profumi conosci già?' : 'I profumi che conosci'}</h1>
        <p className="tenue">{primo ? 'Quelli che hai in casa e quelli che ricordi di aver annusato. Potrai aggiungerne altri quando vuoi.' : 'Quelli che hai in casa e quelli che hai annusato: li uso per capire cosa ti piace.'}</p></header>
      <Ripiano miei={miei} />
      {ricordi.length > 0 && <section><h2 className="t3">Da riascoltare</h2><p className="tenue">Li ricordi con piacere ma non ne hai la certezza. Contano poco finché non li risenti: te li ripropongo ogni tanto.</p><Ripiano miei={ricordi} /></section>}
      <section>
        <input className="campo" type="search" value={testo} onChange={e => setTesto(e.target.value)} placeholder="Cerca per nome o marca" aria-label="Cerca per nome o marca" autoComplete="off" />
        {q.length < 2 && <h2 className="t3">I più diffusi</h2>}
        <p className="piccolo-testo tenue" role="status">{attivo && senzaRete ? 'Senza rete cerco solo tra i profumi femminili.' : attivo && !altri ? 'Cerco in tutto il catalogo…' : q.length > 1 && !voci.length ? `Non trovo «${q}». Prova solo con il nome o solo con la marca.` : ''}</p>
        <ul className="scegli">{voci.map(p => { const m = gia.has(p.gruppo), pr = prove.find(x => x.motivo !== 'ricordo' && c.per.get(x.profumo)?.gruppo === p.gruppo), corso = pr && !m && !rivelata(pr, adesso()), ric = ricordi.some(x => x.p.gruppo === p.gruppo); return (
          <li key={p.gruppo}><button className="scheda" disabled={m || corso} onClick={() => {
            if (pr && !m) cambiaProva(pr.id, x => ({ ...x, mio: true })); else { setScelto(p); window.scrollTo(0, 0) }
          }}><FotoProfumo p={p} /><span className="nota-t">{p.nome}</span><span className="piccolo-testo tenue">{p.marca}</span>{(m || corso || ric) && <span className="piccolo-testo">{m ? 'già tra i tuoi' : corso ? 'lo stai provando' : 'da riascoltare'}</span>}</button></li>) })}</ul>
      </section>
      {primo && <div className="chiudi"><Bottone pieno={miei.length + ricordi.length > 0} onClick={fine}>{miei.length + ricordi.length ? 'Ho finito' : 'Nessuno, inizia'}</Bottone></div>}
    </div>
  )
}

function Voto1({ voce: p, altri, chiudi, prova }: { voce: Voce; altri?: Altri | null; chiudi: (fatto: boolean) => void; prova?: { id: string; piace: number | null; provata: boolean; ricordo: boolean } }) {
  const c = useDati(), [piace, setPiace] = useState<number | null>(prova?.piace ?? null), [come, setCome] = useState<Come | null>(prova ? prova.ricordo ? 'vago' : 'casa' : null), vai = useNavigate()
  const salva = async () => {
    const extra = p.riga && altri ? estrai(altri, p.riga) : undefined
    if (come === 'casa') await mettiMio(p.id, new Set(c.profumi.filter(x => x.gruppo === p.gruppo).map(x => x.id)).add(p.id), piace, extra)
    else if (come === 'bene') { await mettiProvato(p.id, piace!, extra); if (prova?.ricordo) await togliMio(prova.id); vai('/profumo/' + encodeURIComponent(p.id)); return }
    else await mettiRicordo(p.id, piace!, extra)
    chiudi(true)
  }
  const adessoSu = async (dove: 'pelle' | 'cartoncino') => vai('/vota/' + await iniziaProva(p.id, dove, p.riga && altri ? estrai(altri, p.riga) : undefined))
  return (
    <motion.div className="pagina vota mio" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .5, ease: DOLCE }}>
      <div className="chi"><FotoProfumo p={p} /><h1 className="t1">{p.nome}</h1><p className="tenue">{p.marca}</p><ScattaFoto p={p} /></div>
      {prova?.provata ? <p className="centro tenue">Lo hai provato con ScentFinder: valgono i voti di quella prova.</p>
        : <><div className="come">{COME.map(([k, n]) => <Bottone key={k} piccolo pieno={come === k} premuto={come === k} onClick={() => setCome(k)}>{n}</Bottone>)}</div>
          {come === 'adesso' && <div className="come"><p className="t3 centro">Dove lo hai spruzzato?</p><div className="coppia"><Bottone onClick={() => adessoSu('pelle')}>Sulla pelle</Bottone><Bottone onClick={() => adessoSu('cartoncino')}>Sul cartoncino</Bottone></div></div>}
          {come && come !== 'adesso' && <><QuantoPiace titolo={come === 'vago' ? 'Per quello che ricordi, quanto ti piaceva?' : 'Quanto ti piace?'} valore={piace} cambia={setPiace} />
            <Bottone pieno disabled={come !== 'casa' && !piace} onClick={salva}>{come === 'casa' ? piace ? 'Salva tra i miei' : 'Salva, lo voto dopo' : come === 'bene' ? 'Salva il voto' : 'Mettilo da riascoltare'}</Bottone></>}</>}
      <div className="fondo"><button className="link" onClick={() => chiudi(false)}>Torna indietro</button>{prova && <button className="link" onClick={async () => { await togliMio(prova.id); chiudi(true) }}>{prova.ricordo ? 'Toglilo' : 'Non ce l’ho più'}</button>}</div>
    </motion.div>
  )
}

export function CambiaMio() {
  const { id } = useParams(), vai = useNavigate(), tutti = [...useMiei(), ...useRicordi()], m = tutti.find(x => x.p.id === id), [visto] = useState(m)
  const x = m ?? visto, chiudi = () => vai(-1)
  useEffect(() => { if (!x) vai('/miei', { replace: true }) }, [x, vai])
  return x ? <Voto1 voce={x.p} chiudi={chiudi} prova={{ id: x.prova.id, piace: x.prova.voti.sei?.piace ?? null, provata: x.prova.motivo !== 'mio' && x.prova.motivo !== 'ricordo', ricordo: x.prova.motivo === 'ricordo' }} /> : null
}
