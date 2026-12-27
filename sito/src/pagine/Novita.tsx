import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { estrai, type Genere, type Riga } from '../dati'
import { cambia, scegli, useStato } from '../memoria'
import { useDati, useNovita } from '../contesto'
import { Bottone, FotoProfumo } from '../pezzi/comuni'

const GENERE: Record<Genere, string> = { donna: 'femminile', uomo: 'maschile', unisex: 'unisex', '?': '' }
const ORDINE: Record<Genere, number> = { donna: 0, '?': 1, unisex: 2, uomo: 3 }   // il sito consiglia profumi femminili: vengono prima
interface Voce { r: Riga; tipo: 'uscita' | 'arrivo' | 'forse'; anno: number | null; genere: Genere }

export function Novita() {
  const { dati, errore } = useNovita(), c = useDati(), vai = useNavigate(), { prove, proposta } = useStato()
  const [solo, setSolo] = useState(false), [forse, setForse] = useState(false)
  const certe = dati?.info.filter(i => i[0] !== 'forse').length ?? 0
  useEffect(() => { if (certe) cambia(s => s.novitaViste === certe ? s : { ...s, novitaViste: certe }) }, [certe])
  const provati = useMemo(() => new Set(prove.filter(p => p.motivo !== 'ricordo').map(p => c.per.get(p.profumo)?.gruppo)), [prove, c])
  const voci = useMemo<Voce[]>(() => dati ? dati.profumi.map((r, i) => ({ r, tipo: dati.info[i][0], anno: dati.info[i][1], genere: dati.info[i][2] })).filter(v => !solo || v.genere === 'donna').sort((a, b) => ORDINE[a.genere] - ORDINE[b.genere]) : [], [dati, solo])
  const anni = [...new Set(voci.filter(v => v.tipo === 'uscita').map(v => v.anno!))].sort((a, b) => b - a), arrivi = voci.filter(v => v.tipo === 'arrivo'), dubbie = voci.filter(v => v.tipo === 'forse')
  const prossimo = proposta && c.per.get(proposta.id)

  const lista = (x: Voce[]) => <ul className="schede">{x.map(({ r, anno, tipo, genere }) => {
    const p = { id: r[0], nome: r[1], marca: r[2], gruppo: r[8] }, note = new Set(r[7].flat()).size, suo = proposta?.motivo === 'scelto' && proposta.id === p.id, fatto = provati.has(p.gruppo)
    return (
      <li key={p.id} className="scheda nuova"><FotoProfumo p={p} /><h3 className="nota-t">{p.nome}</h3><span className="piccolo-testo tenue">{p.marca}</span>
        <span className="piccolo-testo tenue">{[tipo === 'forse' && anno ? `forse ${anno}` : '', GENERE[genere]].filter(Boolean).join(', ')}</span>
        {fatto ? <span className="piccolo-testo fine">già provato</span> : note < 3 ? <span className="piccolo-testo tenue fine">note in arrivo</span>
          : <Bottone piccolo pieno={suo} premuto={suo} onClick={() => suo ? cambia(s => ({ ...s, proposta: null })) : scegli(p.id, c.per.has(p.id) ? undefined : estrai(dati!, r))}>{suo ? 'È il prossimo' : 'Voglio provarlo'}</Bottone>}</li>)
  })}</ul>

  return (
    <div className="pagina larga novita">
      <header><h1 className="t2">Novità</h1><p className="tenue">Le ultime uscite. Le note restano nascoste finché non li provi.</p></header>
      {errore && <p role="alert">Le novità non si sono caricate. Controlla la rete e riapri la pagina.</p>}
      {dati && <>
        <div className="coppia filtro"><Bottone piccolo pieno={!solo} premuto={!solo} onClick={() => setSolo(false)}>Tutte</Bottone><Bottone piccolo pieno={solo} premuto={solo} onClick={() => setSolo(true)}>Femminili</Bottone></div>
        {proposta?.motivo === 'scelto' && prossimo && <div className="scelto" role="status"><p>Il prossimo che proverai è <strong className="medio">{prossimo.nome}</strong>.</p><Bottone pieno onClick={() => vai('/test')}>Provalo adesso</Bottone></div>}
        {arrivi.length > 0 && <section><h2 className="t3">Appena arrivati nel catalogo</h2><p className="tenue">L’anno di uscita non è ancora indicato.</p>{lista(arrivi)}</section>}
        {anni.map(a => <section key={a}><h2 className="t3">Usciti nel {a}</h2>{lista(voci.filter(v => v.tipo === 'uscita' && v.anno === a))}</section>)}
        {dubbie.length > 0 && <section><h2 className="t3">Da confermare</h2><p className="tenue">Per questi {dubbie.length} l’anno lo dice un solo negozio, e a volte sbaglia.</p>{forse ? lista(dubbie) : <Bottone onClick={() => setForse(true)}>Mostrali</Bottone>}</section>}
        <p className="piccolo-testo tenue">Catalogo aggiornato al {new Date(dati.aggiornato + 'T12:00').toLocaleDateString('it', { day: 'numeric', month: 'long', year: 'numeric' })}.</p>
      </>}
    </div>
  )
}
