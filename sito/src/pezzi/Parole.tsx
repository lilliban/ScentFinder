import { useState } from 'react'
import { motion } from 'motion/react'
import { PAROLE, parola, spiega } from '../parole'
import { paroleDette, type Prova } from '../logica'
import type { Profumo } from '../dati'
import { cambiaProva } from '../memoria'
import { elenco, urlMini, useDati } from '../contesto'

const MAX = 3
/** Dare un nome a cio' che si sente: si sceglie guardando, senza sapere le note. */
export function ScegliParole({ valore, cambia }: { valore: string[]; cambia: (x: string[]) => void }) {
  const tocca = (k: string) => cambia(valore.includes(k) ? valore.filter(y => y !== k) : [...valore, k].slice(-MAX)), u = parola(valore.at(-1) ?? '')
  return (
    <><div className="tocca parole">{PAROLE.map(p => { const on = valore.includes(p.id); return (
      <motion.button key={p.id} type="button" aria-pressed={on} className={on ? 'on' : ''} onClick={() => tocca(p.id)} whileTap={{ scale: .95 }}><img src={urlMini(p.foto)} alt="" /><span className="piccolo-testo">{p.nome}</span></motion.button>) })}</div>
      <p className="tenue spiega" role="status">{u ? `${u.nome}: ${u.vuolDire}.` : 'Tocca una parola per sapere cosa vuol dire.'}</p></>
  )
}
const QUANDO = { subito: 'Subito', due: 'Dopo 2 ore', sei: 'Dopo 6 ore' }
/** Dopo la rivelazione: da dove viene quello che sentivi. */
export function CosaSentivi({ p, prova }: { p: Profumo; prova: Prova }) {
  const c = useDati(), [apri, setApri] = useState(false), dette = paroleDette(prova)
  const daDove = (k: string) => { const n = spiega(c, p, k).slice(0, 4).map(i => c.note[i].nome); return n.length ? `viene da ${elenco(n)}` : 'tra le note dichiarate non c’è un motivo evidente, può nascere dall’insieme' }
  return (
    <section><h2 className="t3">{dette.length ? 'Quello che hai sentito' : 'Che cosa senti?'}</h2>
      {dette.map(d => <div key={d.tappa ?? 'x'} className="sentito">{d.tappa && <p className="tenue">{QUANDO[d.tappa]}</p>}<ul>{d.parole.map(k => { const x = parola(k); return x && <li key={k}><img src={urlMini(x.foto)} alt="" /><p><span className="medio">{x.nome}</span>: {daDove(k)}.</p></li> })}</ul></div>)}
      {!dette.length || apri ? <><p className="tenue">Scegli al massimo tre parole. Ti dico da quali note arrivano.</p><ScegliParole valore={prova.parole ?? []} cambia={parole => { setApri(true); cambiaProva(prova.id, x => ({ ...x, parole })) }} /></>
        : <button className="link indietro" onClick={() => setApri(true)}>{prova.parole?.length ? 'Cambia le parole' : 'Aggiungi altre parole'}</button>}
    </section>
  )
}
export const nomiParole = (x: string[]) => elenco(x.map(k => parola(k)?.nome.toLowerCase() ?? '').filter(Boolean))
