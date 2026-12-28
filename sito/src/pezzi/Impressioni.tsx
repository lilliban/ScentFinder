import { useState } from 'react'
import { IMPRESSIONI, type Prova } from '../logica'
import { cambiaProva } from '../memoria'
import { Bottone } from './comuni'

/** Le sensazioni a parole: servono a capire perche' un profumo non convince del tutto. */
export function Impressioni({ prova }: { prova: Prova }) {
  const x = prova.impressioni ?? [], [testo, setTesto] = useState(prova.appunti ?? '')
  const tocca = (k: string, no?: string) => cambiaProva(prova.id, p => { const o = p.impressioni ?? []; return { ...p, impressioni: o.includes(k) ? o.filter(y => y !== k) : [...o.filter(y => y !== no), k] } })
  return (
    <section className="impressioni"><h2 className="t3">Che effetto ti fa?</h2><p className="tenue">Tocca quello che senti. Mi aiuta a bilanciare i prossimi.</p>
      <div className="chip">{IMPRESSIONI.map(([k, n, no]) => <Bottone key={k} piccolo pieno={x.includes(k)} premuto={x.includes(k)} onClick={() => tocca(k, no)}>{n}</Bottone>)}</div>
      <textarea className="campo" rows={4} maxLength={500} value={testo} onChange={e => setTesto(e.target.value)} onBlur={() => testo.trim() !== (prova.appunti ?? '') && cambiaProva(prova.id, p => ({ ...p, appunti: testo.trim() }))} placeholder="Appunti, con parole tue" aria-label="Appunti, con parole tue" /></section>
  )
}
