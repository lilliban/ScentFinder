import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { motion } from 'motion/react'
import { concentrazione } from '../dati'
import { TAPPE, opposto, piuVicino, simili, type Motivo } from '../logica'
import { cambiaProva, useStato } from '../memoria'
import { elenco, miniNota, maiuscola, useDati, useScoperti } from '../contesto'
import { Bottone, DOLCE, Entra, FonteFoto, FotoProfumo, ScattaFoto, Scheda } from '../pezzi/comuni'
import { CosaSentivi } from '../pezzi/Parole'
import { CheProfumo } from '../pezzi/CheProfumo'
import { Impressioni } from '../pezzi/Impressioni'
import { cifra, nomePiace } from '../pezzi/QuantoPiace'
import { CosaTiPiace } from '../pezzi/NoteAmate'
import { Piramide } from '../pezzi/Piramide'

const PERCHE: Record<Motivo, string> = {
  scoperta: 'Te l’ho proposto per farti scoprire qualcosa di nuovo.',
  riprova: 'Te l’ho proposto per dare un’altra possibilità a una famiglia che non ti era piaciuta.',
  mio: '',
  ricordo: '',
  scelto: 'Lo hai scelto tu.',
  riascolto: 'Lo ricordavi con piacere: te l’ho riproposto per averne la certezza.',
  affine: 'Te l’ho proposto perché somiglia a quello che ti piace.',
}
const TITOLO = { subito: 'Subito', due: 'Dopo 2 ore', sei: 'Dopo 6 ore' }

export function SchedaProfumo() {
  const { id } = useParams(), c = useDati(), vai = useNavigate(), scoperti = useScoperti(), { prove } = useStato()
  const p = c.per.get(id ?? ''), mia = scoperti.filter(s => s.p.id === id).at(-1)?.prova
  const [svela] = useState(() => !!mia && !mia.vista), [guarda, setGuarda] = useState(false)
  useEffect(() => { if (mia && !mia.vista) cambiaProva(mia.id, x => ({ ...x, vista: true })) }, [mia])
  const provati = useMemo(() => new Set(scoperti.map(s => s.p.id)), [scoperti])
  const vicini = useMemo(() => p ? simili(c, p, 4, provati) : [], [c, p, provati])
  const noto = useMemo(() => p ? piuVicino(c, p, scoperti.map(s => s.p)) : null, [c, p, scoperti])
  const lontano = useMemo(() => p ? opposto(c, p, scoperti.map(s => s.p)) : null, [c, p, scoperti])
  if (!p) return <div className="pagina"><p>Questo profumo non è nel catalogo.</p><Link className="link" to="/erbario">Vai all'erbario</Link></div>

  if (!mia && !guarda) { const inCorso = prove.some(x => x.profumo === p.id); return (
    <div className="pagina velo"><FotoProfumo p={p} /><h1 className="t1">{p.nome}</h1><p className="tenue">{p.marca}, {concentrazione(p)}</p>
      <p>{inCorso ? 'Le note si svelano il giorno dopo la prova, così non ti influenzano.' : 'Non l’hai ancora provato: conoscere le note prima può influenzarti.'}</p>
      {!inCorso && <Bottone onClick={() => setGuarda(true)}>Mostrale lo stesso</Bottone>}<Link className="link" to="/voti">Torna ai voti</Link></div>) }

  // Piu' grandi gli ingredienti delle famiglie dominanti: le dosi vere non sono pubbliche.
  const visti = new Set<string>()
  const ingredienti = p.tutte.map(n => ({ n, nome: c.note[n].nome, url: miniNota(c.note[n].nome), peso: c.note[n].fam === p.fam ? 0 : c.note[n].fam === p.fam2 ? 1 : 2 })).sort((a, b) => a.peso - b.peso)
  const conFoto = ingredienti.filter(x => x.url && !visti.has(x.url) && visti.add(x.url)), senza = ingredienti.filter(x => !conFoto.includes(x))
  const agg = (f: number) => c.famiglie[f]
  const voti = mia ? TAPPE.filter(t => mia.voti[t]).map(t => mia.voti[t]!.piace) : []
  const andamento = voti.length > 1 ? voti.at(-1)! > voti[0] ? 'Col passare delle ore ti è piaciuto di più.' : voti.at(-1)! < voti[0] ? 'Col passare delle ore ti è piaciuto di meno.' : 'Ti è piaciuto allo stesso modo per tutto il tempo.' : null
  const ultimo = mia && [...TAPPE].reverse().map(t => mia.voti[t]?.sento).find(Boolean), commento = mia && TAPPE.map(t => mia.voti[t]?.commento).find(x => x && x.tipo !== 'nessuno')
  return (
    <div className="pagina larga">
      <div className="apertura">
        <motion.div className="chi" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .8, ease: DOLCE }}>
          <FotoProfumo p={p} grande /><h1 className="t1">{p.nome}</h1><p className="tenue">{p.marca}{p.anno ? ', ' + p.anno : ', ' + concentrazione(p)}</p>
          <p>{maiuscola(agg(p.fam))}{p.fam2 !== null && `, con una parte ${agg(p.fam2)}`}</p><FonteFoto p={p} /><ScattaFoto p={p} />
        </motion.div>
        <Piramide p={p} svela={svela} />
      </div>
      <div className="blocchi">
        {mia?.motivo === 'mio' && <Entra><h2 className="t3">È tra i tuoi</h2><p>{mia.voti.sei ? `Hai detto: ${nomePiace(mia.voti.sei.piace).toLowerCase()}.` : 'Non mi hai ancora detto quanto ti piace.'}</p><p><Link to={`/miei/${encodeURIComponent(p.id)}`}>{mia.voti.sei ? 'Cambia voto' : 'Votalo'}</Link></p></Entra>}
        {mia && mia.motivo !== 'mio' && <Entra><h2 className="t3">I tuoi voti, {mia.dove === 'pelle' ? 'sulla pelle' : 'sul cartoncino'}</h2>
          <dl className="numeri">{(mia.id.startsWith('p') ? TAPPE.filter(t => mia.voti[t]) : TAPPE).map(t => <div key={t}><dd className="t2">{mia.voti[t] ? cifra(mia.voti[t]!.piace) : 'n.d.'}</dd><dt className="piccolo-testo tenue">{mia.id.startsWith('p') ? 'Nel complesso' : TITOLO[t]}</dt></div>)}</dl>
          {andamento && <p>{andamento}</p>}{ultimo && <p>{ultimo === 'si' ? 'All’ultimo voto lo sentivi ancora bene.' : ultimo === 'appena' ? 'All’ultimo voto lo sentivi appena.' : 'All’ultimo voto era sparito.'}</p>}
          {commento && <p>{commento.testo ? <>Ti hanno detto: «{commento.testo}»</> : commento.tipo === 'bene' ? 'A qualcuno è piaciuto.' : 'A qualcuno non è piaciuto.'}</p>}<p className="tenue">{PERCHE[mia.motivo]}</p></Entra>}
        <CheProfumo p={p} />
        {(p.creatore || p.anno || p.wiki) && <Entra><h2 className="t3">La storia</h2>
          <p>{p.creatore ? `Creato da ${elenco(p.creatore.split(', '))} per ${p.marca}${p.anno ? ' nel ' + p.anno : ''}.` : p.anno ? `${p.marca} lo ha presentato nel ${p.anno}.` : ''}</p>
          {p.wiki && <p><a href={p.wiki} target="_blank" rel="noreferrer">Leggi la sua storia su Wikipedia</a></p>}<p className="piccolo-testo tenue">Fonte: {p.wiki ? 'Wikidata e riechtteuer.com' : 'riechtteuer.com, da negozi e marche'}</p></Entra>}
      </div>
      {mia && <CosaSentivi key={'s' + mia.id} p={p} prova={mia} />}
      {mia && <Impressioni key={mia.id} prova={mia} />}
      {mia && <CosaTiPiace p={p} prova={mia} />}
      <Entra><h2 className="t3">Gli ingredienti</h2><p className="tenue">Più grandi quelli delle famiglie più presenti. Tocca per vedere chi altro li usa.</p>
        <div className="mosaico">{conFoto.map((x, i) => <motion.div key={x.n} className={x.peso === 0 && i < 2 ? 'gr' : x.peso < 2 && i < 5 ? 'me' : 'pi'} whileHover={{ y: -4 }} transition={{ duration: .25 }}><Link to={`/erbario/${encodeURIComponent(x.nome)}`}><img src={x.url!} alt="" loading="lazy" /><span className="nota-t">{x.nome}</span></Link></motion.div>)}</div>
        {senza.length > 0 && <p className="altre">Ci sono anche: {senza.map((x, i) => <span key={x.n}>{i > 0 && ', '}<Link to={`/erbario/${encodeURIComponent(x.nome)}`}>{x.nome}</Link></span>)}</p>}</Entra>
      {vicini.length > 0 && <Entra><h2 className="t3">Gli somigliano</h2><div className="schede">{vicini.map(v => <Scheda key={v.p.id} p={v.p} stato={provati.has(v.p.id) ? 'provato' : 'da provare'} />)}</div></Entra>}
      {mia && noto && <Entra><h2 className="t3">Vicino a uno che conosci</h2><div className="perche"><p>Con {noto.p.nome} ha in comune {elenco(noto.comuni.slice(0, 5).map(n => c.note[n].nome))}.</p><Bottone onClick={() => vai(`/confronto/${encodeURIComponent(p.id)}/${encodeURIComponent(noto.p.id)}`)}>Confronta con {noto.p.nome}</Bottone></div></Entra>}
      {lontano && <Entra><h2 className="t3">All'opposto</h2><Link className="opposto" to={`/profumo/${encodeURIComponent(lontano.p.id)}`}><FotoProfumo p={lontano.p} /><div><span className="nota-t">{lontano.p.nome}</span><p className="piccolo-testo tenue">{lontano.p.marca}, provato</p>
        <p>{lontano.comuni.length ? `In comune solo ${elenco(lontano.comuni.map(n => c.note[n].nome))}.` : 'Nessuna nota in comune.'} Lì trovi {elenco(lontano.p.tutte.filter(n => !lontano.comuni.includes(n)).slice(0, 3).map(n => c.note[n].nome))}.</p></div></Link></Entra>}
    </div>
  )
}
