import { useNavigate } from 'react-router'
import { DOPO, TAPPE, rivelata, rivelazione, tappaAperta, type Tappa } from '../logica'
import { useStato } from '../memoria'
import { orario, useDati, useOra } from '../contesto'
import { cifra } from '../pezzi/QuantoPiace'
import { Bottone, Entra, FotoProfumo } from '../pezzi/comuni'
import { Ricordamelo } from '../pezzi/Promemoria'
import { stessoGiorno } from './Oggi'

const NOME: Record<Tappa, string> = { subito: 'Subito', due: '2 ore', sei: '6 ore' }
export function Voti() {
  const c = useDati(), { prove } = useStato(), ora = useOra(), vai = useNavigate()
  const corso = prove.filter(p => p.motivo !== 'ricordo' && !rivelata(p, ora)).reverse(), svelati = prove.filter(p => p.motivo !== 'mio' && rivelata(p, ora)).reverse()
  const riga = (id: string) => c.per.get(id)
  return (
    <div className="pagina">
      <h1 className="t2">Voti in corso</h1>
      {!corso.length && <><p className="tenue">Qui trovi i profumi che hai spruzzato e a che ora risentirli. Per ora non ne hai.</p><Bottone pieno onClick={() => vai('/test')}>Trova il profumo da provare</Bottone></>}
      <ul className="prove">{corso.map((pr, i) => { const p = riga(pr.profumo); if (!p) return null; const a = tappaAperta(pr, ora); return (
        <li key={pr.id}><Entra ritardo={i * .06} className="prova"><FotoProfumo p={p} /><div><h2 className="nota-t">{p.nome}</h2><p className="piccolo-testo tenue">{p.marca}, {pr.dove === 'pelle' ? 'sulla pelle' : 'sul cartoncino'}</p>
          <dl>{TAPPE.map(t => { const v = pr.voti[t], q = pr.inizio + DOPO[t]; return <div key={t}><dt>{NOME[t]}</dt><dd className={a === t ? 'medio' : ''}>{v ? `${cifra(v.piace)} su 5` : a === t ? 'Adesso' : q > ora ? (stessoGiorno(q, ora) ? orario(q) : 'domani, ' + orario(q)) : 'saltato'}</dd></div> })}</dl>
          {a ? <Bottone piccolo pieno onClick={() => vai('/vota/' + pr.id)}>Vota ora</Bottone> : <p className="piccolo-testo tenue">Note e storia {stessoGiorno(rivelazione(pr), ora) ? 'oggi' : 'domani'} alle 9:00</p>}
          {!a && <Ricordamelo prova={pr} p={p} />}
        </div></Entra></li>) })}</ul>
      {svelati.length > 0 && <><h2 className="t3">Già svelati</h2><ul className="svelati">{svelati.map(pr => { const p = riga(pr.profumo); return p && <li key={pr.id}><button onClick={() => vai(`/profumo/${encodeURIComponent(p.id)}`)}><FotoProfumo p={p} /><span className="nota-t">{p.nome}</span><span className="piccolo-testo">{pr.vista ? '' : 'nuovo'}</span></button></li> })}</ul></>}
    </div>
  )
}
