import { useContext, useEffect, useMemo } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import type { Genere, Novita as DatiNovita, Riga } from '../dati'
import { cambia, useStato } from '../memoria'
import { FotoNegozi, maiuscola, useDati, useNovita } from '../contesto'
import { Bottone, FotoProfumo } from '../pezzi/comuni'

export const GENERE: Record<Genere, string> = { donna: 'femminile', uomo: 'maschile', unisex: 'unisex', '?': 'genere non indicato' }
const ORDINE: Record<Genere, number> = { donna: 0, '?': 1, unisex: 2, uomo: 3 }   // il sito consiglia profumi femminili: vengono prima
export interface Voce { r: Riga; tipo: 'uscita' | 'arrivo' | 'forse'; anno: number | null; genere: Genere; note: string[]; fam: string | null }
export const voci = (d: DatiNovita, famiglie: string[]): Voce[] => d.profumi.map((r, i) => { const note = [...new Set(r[7].flat())].map(n => d.note[n][0]); return { r, tipo: d.info[i][0], anno: d.info[i][1], genere: d.info[i][2], note, fam: note.length > 2 ? famiglie[r[10]] : null } })
const conta = (x: (string | null)[]) => { const k = new Map<string, number>(); for (const y of x) if (y) k.set(y, (k.get(y) ?? 0) + 1); return k }

export function Novita() {
  const { dati, errore } = useNovita(), c = useDati(), vai = useNavigate(), { proposta } = useStato(), [q, setQ] = useSearchParams()
  const certe = dati?.info.filter(i => i[0] !== 'forse').length ?? 0
  useEffect(() => { if (certe) cambia(s => s.novitaViste === certe ? s : { ...s, novitaViste: certe }) }, [certe])
  const tutte = useMemo(() => dati ? voci(dati, c.famiglie) : [], [dati, c])
  const f = { marca: q.get('marca') ?? '', genere: q.get('genere') ?? '', famiglia: q.get('famiglia') ?? '', nota: q.get('nota') ?? '', anno: q.get('anno') ?? '', forse: q.get('forse') === '1' }
  const metti = (k: string, v: string) => setQ(o => { const n = new URLSearchParams(o); if (v) n.set(k, v); else n.delete(k); return n }, { replace: true })
  const va = (v: Voce, salta?: string) => (f.forse || v.tipo !== 'forse') && (salta === 'marca' || !f.marca || v.r[2] === f.marca) && (salta === 'genere' || !f.genere || v.genere === f.genere) && (salta === 'famiglia' || !f.famiglia || v.fam === f.famiglia)
    && (salta === 'nota' || !f.nota || v.note.includes(f.nota)) && (salta === 'anno' || !f.anno || String(v.anno) === f.anno)
  const foto = useContext(FotoNegozi), brutta = (v: Voce) => { const x = foto[v.r[8]]; return !x ? 2 : x[2]?.[6] === 2 ? 1 : 0 }   // senza foto o con la scatola: in fondo
  const viste = tutte.filter(v => va(v)).sort((a, b) => (b.anno ?? 9999) - (a.anno ?? 9999) || brutta(a) - brutta(b) || ORDINE[a.genere] - ORDINE[b.genere] || b.r[9] - a.r[9])
  // Ogni elenco mostra solo scelte che danno risultati con gli altri filtri.
  const scelte = (k: string, di: (v: Voce) => (string | null)[], nome: (s: string) => string, ordina: (a: [string, number], b: [string, number]) => number) => [...conta(tutte.filter(v => va(v, k)).flatMap(di))].sort(ordina).map(([v, n]) => <option key={v} value={v}>{nome(v)} ({n})</option>)
  const az = (a: [string, number], b: [string, number]) => a[0].localeCompare(b[0], 'it'), piu = (a: [string, number], b: [string, number]) => b[1] - a[1]
  const attivi = [f.marca, f.genere, f.famiglia, f.nota, f.anno].filter(Boolean).length, dubbie = tutte.filter(v => v.tipo === 'forse').length
  const prossimo = proposta?.motivo === 'scelto' && c.per.get(proposta.id)
  const filtro = (k: 'marca' | 'genere' | 'famiglia' | 'nota' | 'anno', etichetta: string, tutti: string, opzioni: React.ReactNode) => (
    <label className={'filtro-uno' + (f[k] ? ' attivo' : '')}><span className="piccolo-testo tenue">{etichetta}</span><select value={f[k]} onChange={e => metti(k, e.target.value)}><option value="">{tutti}</option>{opzioni}</select></label>)
  const gruppi = [...new Set(viste.map(v => v.anno))]
  return (
    <div className="pagina larga novita">
      <header><h1 className="t2">Novità</h1><p className="tenue">Le ultime uscite. Toccane una per vedere di cosa è fatta.</p></header>
      {errore && <p role="alert">Le novità non si sono caricate. Controlla la rete e riapri la pagina.</p>}
      {prossimo && <div className="scelto" role="status"><p>Il prossimo che proverai è <strong className="medio">{prossimo.nome}</strong>.</p><Bottone pieno onClick={() => vai('/test')}>Provalo adesso</Bottone></div>}
      {dati && <>
        <div className="filtri">
          {filtro('genere', 'Per chi', 'Tutti', scelte('genere', v => [v.genere], s => maiuscola(GENERE[s as Genere]), (a, b) => ORDINE[a[0] as Genere] - ORDINE[b[0] as Genere]))}
          {filtro('famiglia', 'Famiglia', 'Tutte', scelte('famiglia', v => [v.fam], maiuscola, piu))}
          {filtro('nota', 'Ingrediente', 'Tutti', scelte('nota', v => v.note, maiuscola, az))}
          {filtro('marca', 'Marca', 'Tutte', scelte('marca', v => [v.r[2]], s => s, az))}
          {filtro('anno', 'Uscita', 'Tutti gli anni', scelte('anno', v => [v.anno ? String(v.anno) : null], s => s, (a, b) => Number(b[0]) - Number(a[0])))}
          <label className="spunta"><input type="checkbox" checked={f.forse} onChange={e => metti('forse', e.target.checked ? '1' : '')} /><span>Anche {dubbie} con l’anno da confermare</span></label>
        </div>
        <p className="tenue" role="status">{viste.length} {viste.length === 1 ? 'profumo' : 'profumi'}{attivi > 0 && <> <button className="link" onClick={() => setQ({}, { replace: true })}>Togli i filtri</button></>}</p>
        {!viste.length && <p>Nessuna novità con questi filtri. Prova a toglierne uno.</p>}
        {gruppi.map(a => <section key={a ?? 0}><h2 className="t3">{a ? `Usciti nel ${a}` : 'Appena arrivati nel catalogo'}</h2>
          <ul className="schede">{viste.filter(v => v.anno === a).map(v => <li key={v.r[0]}><Link className="scheda" to={`/novita/${encodeURIComponent(v.r[0])}`}><FotoProfumo p={{ nome: v.r[1], gruppo: v.r[8] }} /><h3 className="nota-t">{v.r[1]}</h3><span className="piccolo-testo tenue">{v.r[2]}</span>
            <span className="piccolo-testo">{v.fam ? maiuscola(v.fam) : 'Note in arrivo'}</span><span className="piccolo-testo tenue">{maiuscola(GENERE[v.genere])}{v.tipo === 'forse' && ', anno da confermare'}</span></Link></li>)}</ul></section>)}
        <p className="piccolo-testo tenue">Catalogo aggiornato al {new Date(dati.aggiornato + 'T12:00').toLocaleDateString('it', { day: 'numeric', month: 'long', year: 'numeric' })}.</p>
      </>}
    </div>
  )
}
