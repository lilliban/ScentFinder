import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { caricaAltri, estrai } from '../dati'
import { cambia, mettiMio, mettiRicordo, useStato } from '../memoria'
import { useDati } from '../contesto'
import { Bottone } from '../pezzi/comuni'

/** Porta la collezione su un altro dispositivo con un link: #/porta?miei=id,id&ricordi=id,id. Niente passa da un server. */
export function Porta() {
  const [q] = useSearchParams(), c = useDati(), vai = useNavigate(), { prove } = useStato(), [errore, setErrore] = useState(false), [attesa, setAttesa] = useState(false), fatto = useRef(false)
  const ids = (k: string) => (q.get(k) ?? '').split(',').filter(Boolean).slice(0, 200), miei = ids('miei'), ricordi = ids('ricordi')
  useEffect(() => { caricaAltri().catch(() => {}) }, [])
  const aggiungi = async () => {
    if (fatto.current) return
    fatto.current = true; setAttesa(true); setErrore(false)
    try {
      const altri = [...miei, ...ricordi].every(i => c.per.has(i)) ? null : await caricaAltri(), gia = new Set(prove.map(p => p.profumo))
      for (const [lista, mio] of [[miei, true], [ricordi, false]] as const) for (const id of lista) {
        const r = c.per.has(id) ? undefined : altri?.profumi.find(x => x[0] === id)
        if (gia.has(id) || !c.per.has(id) && !r) continue
        const e = r && estrai(altri!, r)
        if (mio) await mettiMio(id, new Set([id]), null, e); else await mettiRicordo(id, 4, e)
      }
      await cambia(s => ({ ...s, benvenuto: true })); vai('/miei', { replace: true })
    } catch { fatto.current = false; setAttesa(false); setErrore(true) }
  }
  const n = miei.length + ricordi.length
  if (!n) return <div className="pagina"><p>Questo link non contiene profumi.</p><Link className="link" to="/">Vai all’inizio</Link></div>
  return (
    <div className="pagina"><h1 className="t2">Porta qui i tuoi profumi</h1><p>{miei.length} che hai in casa e {ricordi.length} da riascoltare.</p>
      {errore && <p role="alert">Non riesco a caricarli. Controlla la rete e riprova.</p>}
      <Bottone pieno disabled={attesa} onClick={aggiungi}>{attesa ? 'Un momento' : 'Aggiungili su questo dispositivo'}</Bottone></div>
  )
}
