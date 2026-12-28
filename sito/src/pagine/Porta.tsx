import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { caricaAltri, estrai } from '../dati'
import { cambia, mettiMio, mettiProvato, mettiRicordo, useStato, type Dettagli } from '../memoria'
import { IMPRESSIONI } from '../logica'
import { useDati } from '../contesto'
import { Bottone } from '../pezzi/comuni'

type Provato = Dettagli & { id: string; piace: number }
/** Un link lo puo' scrivere chiunque: si tiene solo cio' che ha la forma giusta. */
function leggi(s: string | null): Provato[] {
  try {
    const x: unknown = JSON.parse(s ?? '[]'); if (!Array.isArray(x)) return []
    return x.slice(0, 50).filter(p => typeof p?.id === 'string' && p.piace >= 1 && p.piace <= 5 && p.piace * 2 % 1 === 0).map(p => ({ id: p.id, piace: p.piace, dove: p.dove === 'pelle' ? 'pelle' : 'cartoncino', sento: ['si', 'appena', 'no'].includes(p.sento) ? p.sento : undefined,
      impressioni: Array.isArray(p.impressioni) ? p.impressioni.filter((k: unknown) => IMPRESSIONI.some(i => i[0] === k)) : undefined, appunti: typeof p.appunti === 'string' ? p.appunti.slice(0, 500) : undefined }))
  } catch { return [] }
}
/** Porta la collezione su un altro dispositivo con un link: #/porta?miei=id,id&ricordi=id,id. Niente passa da un server. */
export function Porta() {
  const [q] = useSearchParams(), c = useDati(), vai = useNavigate(), { prove } = useStato(), [errore, setErrore] = useState(false), [attesa, setAttesa] = useState(false), fatto = useRef(false)
  const ids = (k: string) => (q.get(k) ?? '').split(',').filter(Boolean).slice(0, 200), miei = ids('miei'), ricordi = ids('ricordi'), provati = leggi(q.get('provati'))
  useEffect(() => { caricaAltri().catch(() => {}) }, [])
  const aggiungi = async () => {
    if (fatto.current) return
    fatto.current = true; setAttesa(true); setErrore(false)
    try {
      const altri = [...miei, ...ricordi, ...provati.map(x => x.id)].every(i => c.per.has(i)) ? null : await caricaAltri(), gia = new Set(prove.map(p => p.profumo))
      for (const [lista, mio] of [[miei, true], [ricordi, false]] as const) for (const id of lista) {
        const r = c.per.has(id) ? undefined : altri?.profumi.find(x => x[0] === id)
        if (gia.has(id) || !c.per.has(id) && !r) continue
        const e = r && estrai(altri!, r)
        if (mio) await mettiMio(id, new Set([id]), null, e); else await mettiRicordo(id, 4, e)
      }
      for (const x of provati) {
        const r = c.per.has(x.id) ? undefined : altri?.profumi.find(y => y[0] === x.id)
        if (prove.some(p => p.profumo === x.id && p.motivo !== 'ricordo') || !c.per.has(x.id) && !r) continue
        await mettiProvato(x.id, x.piace, r && estrai(altri!, r), x)
      }
      await cambia(s => ({ ...s, benvenuto: true })); vai(provati.length === 1 && !miei.length && !ricordi.length ? '/profumo/' + encodeURIComponent(provati[0].id) : '/miei', { replace: true })
    } catch { fatto.current = false; setAttesa(false); setErrore(true) }
  }
  const n = miei.length + ricordi.length + provati.length
  if (!n) return <div className="pagina"><p>Questo link non contiene profumi.</p><Link className="link" to="/">Vai all’inizio</Link></div>
  return (
    <div className="pagina"><h1 className="t2">Porta qui i tuoi profumi</h1><p>{[miei.length && `${miei.length} che hai in casa`, ricordi.length && `${ricordi.length} da riascoltare`, provati.length && (provati.length === 1 ? 'Un profumo già provato, con il tuo voto' : `${provati.length} già provati, con i tuoi voti`)].filter(Boolean).join(', ')}.</p>
      {errore && <p role="alert">Non riesco a caricarli. Controlla la rete e riprova.</p>}
      <Bottone pieno disabled={attesa} onClick={aggiungi}>{attesa ? 'Un momento' : n === 1 ? 'Salvalo su questo dispositivo' : 'Aggiungili su questo dispositivo'}</Bottone></div>
  )
}
