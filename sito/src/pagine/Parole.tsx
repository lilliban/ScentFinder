import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { ACCORDI, accordi } from '../accordi'
import { CONCENTRAZIONI, PAROLE } from '../parole'
import { elenco, urlFoto, urlMini, useDati, useLargo, useScoperti } from '../contesto'
import { BoccettaStrati } from '../pezzi/Boccetta'
import { DOLCE } from '../pezzi/comuni'

// Ore sulla riga del tempo: 0, 2, 8, 24. La scala e' compressa: le prime ore sono quelle in cui cambia di piu'.
const TEMPO = [
  { t: 'Testa', foto: ['bergamotto', 'limone', 'pepe-rosa'], da: 0, a: 40, testo: 'Agrumi, erbe, spezie fresche. È la prima impressione, e svanisce presto.' },
  { t: 'Cuore', foto: ['rosa', 'gelsomino', 'pesca'], da: 18, a: 74, testo: 'Fiori, frutta, spezie calde. Si sente bene dopo circa due ore e ne dura più o meno quattro.' },
  { t: 'Fondo', foto: ['vaniglia', 'legno-di-cedro', 'ambra'], da: 42, a: 100, testo: 'Legni, resine, vaniglia, muschio. Dopo otto ore resta solo lui, anche fino al giorno dopo.' },
]
const GLOSSARIO = [
  ['Scia', 'Quello che resta nell’aria quando passi. In francese, sillage.'],
  ['Cartoncino', 'La striscia di carta per annusare in negozio, o mouillette. Mostra il profumo com’è, senza il calore della pelle.'],
  ['Soliflore', 'Un profumo che racconta un fiore solo.'],
  ['Aldeidi', 'Molecole che danno una luce frizzante e saponata, come bucato steso. Le ha rese famose Chanel N°5.'],
  ['Indolico', 'L’ombra un po’ animale dei fiori bianchi molto maturi, come il gelsomino.'],
  ['Assoluta', 'Un’essenza densa e molto concentrata, ottenuta con solventi dai fiori troppo delicati per il vapore.'],
  ['Headspace', 'Una tecnica che cattura l’aria intorno a un fiore e la analizza, per ricostruirne l’odore senza coglierlo.'],
]
/** La grammatica minima per capire cosa si annusa e saperlo dire. */
export function Parole() {
  const c = useDati(), largo = useLargo(), miei = [...new Map(useScoperti().map(s => [s.p.gruppo, s.p])).values()]
  return (
    <div className="pagina larga imparare">
      <header><h1 className="t2">Le parole del profumo</h1><p className="tenue">Quello che serve per capire cosa stai annusando, e per dirlo.</p></header>
      <section><h2 className="t3">Un profumo cambia con le ore</h2>
        <div className="ore">{TEMPO.map((x, i) => <div key={x.t}>
          <div className="durata"><motion.div style={{ marginLeft: x.da + '%', width: x.a - x.da + '%' }} initial={{ clipPath: 'inset(0 100% 0 0)' }} whileInView={{ clipPath: 'inset(0 0% 0 0)' }} viewport={{ once: true }} transition={{ delay: i * .35, duration: 1.1, ease: DOLCE }}>{x.foto.map(f => <span key={f} style={{ backgroundImage: `url(${urlFoto(f)})` }} />)}</motion.div></div>
          <p style={{ '--da': x.da + '%' } as CSSProperties}><span className="nota-t">{x.t}</span> {x.testo}</p></div>)}</div>
        <p className="tenue">Per questo ti chiedo il voto tre volte: ogni voto parla di note diverse.</p></section>
      <section><h2 className="t3">Gli accordi</h2><p className="tenue">Note che insieme diventano un odore nuovo, con un nome suo.</p>
        <div className="accordi">{ACCORDI.map(a => { const suoi = miei.filter(p => accordi(c, p).some(y => y.id === a.id)).slice(0, 3); return (
          <article key={a.id}><BoccettaStrati larga={largo ? 110 : 92} foto={a.foto.map(f => ({ url: urlMini(f), nome: f.replaceAll('-', ' ') }))} /><div><h3 className="nota-t">{a.nome}</h3><p>{a.testo}</p>{suoi.length > 0 && <p className="tenue">Tra quelli che conosci: {elenco(suoi.map(p => p.nome))}.</p>}</div></article>) })}</div></section>
      <section><h2 className="t3">Le parole per dire cosa senti</h2><ul className="vocabolario">{PAROLE.map(p => <li key={p.id}><img src={urlMini(p.foto)} alt="" loading="lazy" /><p><span className="nota-t">{p.nome}</span>{p.vuolDire}</p></li>)}</ul></section>
      <section><h2 className="t3">Cosa c’è scritto sulla boccetta</h2><p className="tenue">Il nome dice quanta essenza contiene, di solito. Più ce n’è, più dura.</p>
        <dl className="voci">{['eau-de-cologne', 'eau-de-toilette', 'eau-de-parfum', 'parfum'].map(k => CONCENTRAZIONI[k]).map(x => <div key={x.nome}><dt className="nota-t">{x.nome}, {x.quanto}</dt><dd>{x.durata}</dd></div>)}</dl></section>
      <section><h2 className="t3">Altre parole che sentirai</h2><dl className="voci">{GLOSSARIO.map(([k, t]) => <div key={k}><dt className="nota-t">{k}</dt><dd>{t}</dd></div>)}</dl></section>
      <p className="piccolo-testo tenue">Per saperne di più: Giorgia Martone, La grammatica dei profumi, Gribaudo. <Link to="/fonti">Tutte le fonti</Link></p>
    </div>
  )
}
