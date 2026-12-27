import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { concentrazione } from '../dati'
import { MAX_AL_GIORNO, prossimo, type Dove } from '../logica'
import { adesso, cambia, useStato } from '../memoria'
import { useDati } from '../contesto'
import { Boccetta } from '../pezzi/Boccetta'
import { Bottone, DOLCE, FotoProfumo } from '../pezzi/comuni'
import { stessoGiorno } from './Oggi'

const ATTESA = 2700
export function Test() {
  const c = useDati(), vai = useNavigate(), s = useStato()
  const [giro, setGiro] = useState(0), [pronto, setPronto] = useState(false), [dove, setDove] = useState<Dove | null>(null)
  const fatto = useRef(false)
  const p = s.proposta && c.per.get(s.proposta.id)
  const troppi = s.prove.filter(x => x.motivo !== 'mio' && x.motivo !== 'ricordo' && stessoGiorno(x.inizio, adesso())).length >= MAX_AL_GIORNO && !dove

  // La proposta resta la stessa anche se chiudi l'app: niente pesca finche' non esce quello che vuoi.
  useEffect(() => { if (!s.proposta || !c.per.has(s.proposta.id)) { const x = prossimo(c, s.prove, s.nonTrovati); cambia(o => ({ ...o, proposta: x && { id: x.profumo.id, motivo: x.motivo } })) } }, [c, s.proposta, s.prove, s.nonTrovati])
  useEffect(() => { setPronto(false); const t = setTimeout(() => setPronto(true), ATTESA); return () => clearTimeout(t) }, [giro])

  const altro = () => { if (fatto.current) return; cambia(o => o.proposta ? { ...o, nonTrovati: [...o.nonTrovati, o.proposta.id], proposta: null } : o); setGiro(giro + 1) }
  const scegli = (d: Dove) => {
    if (fatto.current || !s.proposta) return
    fatto.current = true; setDove(d)
    const id = Date.now().toString(36), { id: profumo, motivo } = s.proposta
    setTimeout(async () => { await cambia(o => ({ ...o, proposta: null, prove: [...o.prove, { id, profumo, motivo, inizio: adesso(), agg: adesso(), dove: d, voti: {} }] })); vai('/vota/' + id, { replace: true }) }, 750)
  }
  if (troppi) return <div className="attesa"><p className="t3">Per oggi basta così</p><p>Dopo tre profumi il naso si stanca. Torna domani.</p><Link className="link" to="/">Torna a Oggi</Link></div>
  return (
    <AnimatePresence mode="wait">
      {!pronto || !p ? (
        <motion.div key={'carica' + giro} className="caricamento" role="status" exit={{ opacity: 0, scale: 1.04 }} transition={{ duration: .4 }}>
          {pronto && !p ? <><p className="t3">Li hai provati tutti</p><Link className="link" to="/gusto">Guarda il tuo gusto</Link></>
            : <><Boccetta livello={1} larga={220} onda durata={ATTESA / 1000 - .1} /><p className="t3">Sto scegliendo il tuo profumo</p></>}
        </motion.div>
      ) : (
        <motion.div key={p.id} className="proposta" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="grande" initial={{ y: 40, opacity: 0, scale: .94 }} animate={{ y: 0, opacity: 1, scale: 1 }} transition={{ duration: 1, ease: DOLCE }}><FotoProfumo p={p} /></motion.div>
          <motion.div className="scelta" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: .35, duration: .7, ease: DOLCE }}>
            <h1 className="t1">{p.nome}</h1><p className="tenue">{p.marca}, {concentrazione(p)}</p>
            <p className="dove">Dove lo spruzzi?</p>
            <div className="coppia">
              <Bottone pieno={dove === 'pelle'} premuto={dove === 'pelle'} onClick={() => scegli('pelle')}>Sulla pelle</Bottone>
              <Bottone pieno={dove === 'cartoncino'} premuto={dove === 'cartoncino'} onClick={() => scegli('cartoncino')}>Sul cartoncino</Bottone>
            </div>
            <div className="fondo"><button className="link" onClick={altro}>Qui non c'è, dammene un altro</button><Link className="link" to="/">Esci</Link></div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
