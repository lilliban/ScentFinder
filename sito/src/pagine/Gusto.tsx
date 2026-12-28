import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { famiglie, giudizio } from '../logica'
import { esporta, importa } from '../memoria'
import { conAccount } from '../nuvola'
import { Account } from './Accedi'
import { elenco, maiuscola, urlFoto, useDati, useScoperti } from '../contesto'
import { BoccettaFamiglia } from '../pezzi/Boccetta'
import { CosaHoCapito, NoteAmate } from '../pezzi/NoteAmate'
import { Bottone, DOLCE, Entra } from '../pezzi/comuni'
import { Ripiano, useMiei, useRicordi } from '../pezzi/Ripiano'

const FOTO = ['agrumi', 'rosa', 'pesca', 'spezie', 'erbe', 'sandalo', 'ambra', 'cioccolato', 'muschio', 'note-marine', 'oud']
const PLURALI = ['gli agrumati', 'i floreali', 'i fruttati', 'gli speziati', 'i verdi', 'i legnosi', 'gli ambrati', 'i gourmand', 'i muschiati', 'i freschi', 'cuoio, oud e tabacco']

function Copia() {
  const r = useRef<HTMLInputElement>(null), [m, setM] = useState('')
  const salva = async () => { const u = URL.createObjectURL(await esporta()), a = document.createElement('a'); a.href = u; a.download = `scentfinder-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); setM('Copia salvata.') }
  return (
    <section className="copia"><h2 className="t3">I tuoi dati</h2>{conAccount ? <Account /> : <p className="tenue">Voti e foto stanno solo su questo dispositivo. Per portarli su un altro, salva una copia e aprila lì.</p>}
      <input ref={r} type="file" accept="application/json,.json" hidden onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) try { await importa(f); setM('Copia aperta: i voti sono stati uniti.') } catch { setM('Questo file non è una copia di ScentFinder.') } }} />
      <div className="fondo"><button className="link" onClick={salva}>Salva una copia</button><button className="link" onClick={() => r.current?.click()}>Apri una copia</button><Link className="link" to="/fonti">Fonti e foto</Link></div><p role="status" className="piccolo-testo">{m}</p></section>
  )
}

function Miei() {
  const vai = useNavigate(), miei = useMiei(), ricordi = useRicordi()
  return <section className="miei"><h2 className="t3">I tuoi profumi</h2>{miei.length > 0 && <Ripiano miei={miei} />}<Bottone onClick={() => vai('/miei')}>{miei.length ? 'Aggiungine un altro' : 'Aggiungi quelli che conosci'}</Bottone>{ricordi.length > 0 && <><h2 className="t3">Da riascoltare</h2><Ripiano miei={ricordi} /></>}</section>
}

export function Gusto() {
  const c = useDati(), prove = useScoperti().map(s => s.prova).filter(p => giudizio(p) !== null), n = prove.length, f = famiglie(c, prove)
  const provate = f.map((x, i) => ({ ...x, i })).filter(x => x.prove).sort((a, b) => b.media * b.prove / (b.prove + 1) - a.media * a.prove / (a.prove + 1))
  const amate = provate.filter(x => x.media >= .25 && x.piaciuti).slice(0, 2), nuove = f.flatMap((x, i) => x.prove ? [] : [c.famiglie[i]])
  if (!n) return <div className="pagina"><h1 className="t2">Il tuo gusto</h1><CosaHoCapito /><NoteAmate /><h2 className="t3">Le famiglie</h2><p>Si disegna un profumo alla volta. Le prime boccette si riempiono il giorno dopo la tua prima prova.</p><div className="famiglie vuote">{[1, 5, 4].map(i => <div key={i}><BoccettaFamiglia url="" livello={0} ritardo={0} /><span className="nota-t">{maiuscola(c.famiglie[i])}</span></div>)}</div><Miei /><Copia /></div>
  const momenti = n < 6 ? [] : [Math.ceil(n / 3), Math.ceil(2 * n / 3), n].map(k => ({ k, top: famiglie(c, prove.slice(0, k)).map((x, i) => ({ i, v: x.media * x.prove / (x.prove + 1) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 3) }))
  return (
    <div className="pagina larga">
      <header><h1 className="t2">{amate.length ? `Ti piacciono ${elenco(amate.map(x => PLURALI[x.i]))}` : 'Sto ancora capendo cosa ti piace'}</h1>
      <p className="tenue">Dopo {n} {n === 1 ? 'profumo' : 'profumi'}. Più è piena la boccetta, più ti piace la famiglia.</p></header>
      <div className="famiglie">{provate.map((x, k) => <div key={x.i}><BoccettaFamiglia url={urlFoto(FOTO[x.i])} livello={Math.max(.06, (x.media + 1) / 2)} ritardo={(k % 4) * .1} /><h2 className="nota-t">{maiuscola(c.famiglie[x.i])}</h2>
        <p className="piccolo-testo tenue">{x.piaciuti} {x.piaciuti === 1 ? 'piaciuto' : 'piaciuti'} su {x.prove}{x.stato === 'meno' ? ', te la propongo meno' : x.stato === 'esclusa' ? ', non te la propongo più' : ''}</p></div>)}</div>
      <CosaHoCapito /><NoteAmate />
      {nuove.length > 0 && <p>Ancora da provare: {nuove.join('; ')}.</p>}
      {momenti.length > 0 && <Entra><h2 className="t3">Come si è spostato</h2><div className="momenti">{momenti.map(({ k, top }, r) => <div key={k}><span>{k === n ? `Oggi, ${n}` : `Primi ${k}`}</span><div>{top.map((x, i) => <motion.img key={x.i} src={urlFoto(FOTO[x.i])} alt={c.famiglie[x.i]} title={c.famiglie[x.i]} style={{ width: [88, 68, 50][i], height: [88, 68, 50][i] }} initial={{ scale: .5 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ delay: r * .15 + i * .08, duration: .6, ease: DOLCE }} />)}</div></div>)}</div></Entra>}
      <Miei />
      <Copia />
    </div>
  )
}
