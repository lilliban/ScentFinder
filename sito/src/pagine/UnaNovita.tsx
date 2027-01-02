import { useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { motion } from 'motion/react'
import { concentrazione, estrai, incorpora } from '../dati'
import { cambia, scegli, useStato } from '../memoria'
import { Dati, elenco, maiuscola, miniNota, useDati, useNovita } from '../contesto'
import { Bottone, DOLCE, FonteFoto, FotoProfumo } from '../pezzi/comuni'
import { CheProfumo } from '../pezzi/CheProfumo'
import { Piramide } from '../pezzi/Piramide'
import { GENERE, voci } from './Novita'

/** Scheda di una nuova uscita: qui le note si vedono subito, perche' l'hai chiesto tu. */
export function UnaNovita() {
  const { id } = useParams(), { dati, errore } = useNovita(), base = useDati(), vai = useNavigate(), { prove, proposta } = useStato()
  const v = useMemo(() => dati ? voci(dati, base.famiglie).find(x => x.r[0] === id) : undefined, [dati, base, id])
  const c = useMemo(() => v ? incorpora(base, [estrai(dati!, v.r)]) : base, [base, dati, v]), p = v && c.per.get(v.r[0])
  if (!dati && !errore) return <div className="pagina" aria-busy="true" />
  if (!v || !p) return <div className="pagina"><p>{errore ? 'Non riesco a caricarla. Controlla la rete.' : 'Questa novità non è più in elenco.'}</p><Link className="link" to="/novita">Torna alle novità</Link></div>
  const note = v.note.length > 2, suo = proposta?.motivo === 'scelto' && proposta.id === p.id, provato = prove.some(x => x.motivo !== 'ricordo' && base.per.get(x.profumo)?.gruppo === p.gruppo)
  return (
    <Dati.Provider value={c}>
      <div className="pagina larga">
        <button className="link indietro" onClick={() => vai(-1)}>Torna alle novità</button>
        <div className="apertura">
          <motion.div className="chi" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .7, ease: DOLCE }}>
            <FotoProfumo p={p} grande /><h1 className="t1">{p.nome}</h1><p className="tenue">{p.marca}, {concentrazione(p)}</p>
            {note && <p className="t3">{maiuscola(c.famiglie[p.fam])}{p.fam2 !== null && <span className="sfumatura">con una parte {c.famiglie[p.fam2]}</span>}</p>}
            <p>{maiuscola(GENERE[v.genere])}{v.anno && (v.tipo === 'forse' ? `, forse del ${v.anno}` : `, uscito nel ${v.anno}`)}</p>
            {p.creatore && <p className="tenue">Creato da {elenco(p.creatore.split(', '))}</p>}<FonteFoto p={p} />
            {provato ? <p className="medio">Lo hai già provato</p> : note ? <Bottone pieno={suo} premuto={suo} onClick={() => suo ? cambia(s => ({ ...s, proposta: null })) : scegli(p.id, base.per.has(p.id) ? undefined : estrai(dati!, v.r))}>{suo ? 'È il prossimo da provare' : 'Voglio provarlo'}</Bottone> : null}
          </motion.div>
          {note ? <Piramide p={p} svela={false} /> : <p className="tenue">Le note non sono ancora state pubblicate. Appena arrivano le trovi qui.</p>}
        </div>
        {note && <CheProfumo p={p} />}
        {note && <section><h2 className="t3">Di cosa è fatto</h2><div className="fiori">{p.tutte.map(n => { const nome = c.note[n].nome, u = miniNota(nome), x = <>{u ? <img src={u} alt="" loading="lazy" /> : <span className="vuota" />}<span className="nota-t">{nome}</span><span className="piccolo-testo tenue">{c.note[n].fam >= 0 ? c.famiglie[c.note[n].fam] : ''}</span></>
          return <div key={n}>{base.note.some(y => y.nome === nome) ? <Link to={`/erbario/${encodeURIComponent(nome)}`}>{x}</Link> : <span className="ferma">{x}</span>}</div> })}</div></section>}
      </div>
    </Dati.Provider>
  )
}
