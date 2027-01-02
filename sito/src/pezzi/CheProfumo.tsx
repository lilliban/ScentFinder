import { Link } from 'react-router'
import type { Profumo } from '../dati'
import { accordi } from '../accordi'
import { CONCENTRAZIONI } from '../parole'
import { useDati } from '../contesto'

/** L'accordo riconosciuto e quanto dura di solito una concentrazione come la sua. */
export function CheProfumo({ p }: { p: Profumo }) {
  const c = useDati(), a = accordi(c, p), k = CONCENTRAZIONI[p.conc]
  if (!a.length && !k) return null
  return (
    <section><h2 className="t3">{a.length ? `È ${a.map(x => x.che).join(' e ')}` : 'Quanto dura, di solito'}</h2>
      {a.map(x => <p key={x.id}>{x.testo}</p>)}{k && <p>{k.nome}: di solito contiene il {k.quanto} di essenza. È {k.durata}.</p>}
      <p className="piccolo-testo tenue">{a.length > 0 && 'L’ho riconosciuto dalle note, non lo dichiara la marca. '}<Link to="/parole">Le parole del profumo</Link></p></section>
  )
}
