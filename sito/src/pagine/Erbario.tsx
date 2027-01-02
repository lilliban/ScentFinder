import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { motion } from 'motion/react'
import { doveSiSente, esito, insieme } from '../logica'
import { chiaveNota, elenco, fotoNota, miniNota, maiuscola, useDati, useLargo, useScoperti, type Provato } from '../contesto'
import { paroleDellaNota } from '../parole'
import { CURIOSITA, ricostruita } from '../curiosita'
import { Bottone, DOLCE, Entra, Scheda } from '../pezzi/comuni'
import { useIdPulito } from '../pezzi/Boccetta'

const COME = { piace: 'ti è piaciuto', nonpiace: 'non ti è piaciuto', neutro: 'così così' }
const unici = (x: Provato[]) => [...new Map(x.map(s => [s.p.id, s])).values()]
const piatto = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function Erbario() {
  const c = useDati(), scoperti = unici(useScoperti()), [cerca, setCerca] = useState('')
  const ordine = useMemo(() => c.note.map((n, i) => ({ ...n, i, q: c.con[i].length })).sort((a, b) => b.q - a.q), [c])
  const mie = new Set(scoperti.flatMap(s => s.p.tutte)), q = piatto(cerca.trim())
  const viste = new Set<string>()
  const note = q ? ordine.filter(n => piatto(n.nome).includes(q)).slice(0, 24) : ordine.filter(n => { const k = chiaveNota(n.nome); return k && !viste.has(k) && viste.add(k) }).sort((a, b) => Number(mie.has(b.i)) - Number(mie.has(a.i))).slice(0, 60)
  const profumi = q.length > 1 ? c.profumi.filter(p => piatto(p.nome + ' ' + p.marca).includes(q)).sort((a, b) => b.negozi - a.negozi).slice(0, 8) : []
  const provati = new Set(scoperti.map(s => s.p.id))
  return (
    <div className="pagina larga">
      <header><h1 className="t2">Erbario</h1><p className="tenue">Nuovo in questo mondo? Inizia da <Link to="/parole">le parole del profumo</Link>.</p></header>
      <input className="campo" type="search" value={cerca} onChange={e => setCerca(e.target.value)} placeholder="Cerca un ingrediente o un profumo" aria-label="Cerca un ingrediente o un profumo" />
      {!q && scoperti.length > 0 && <section><h2 className="t3">I profumi che hai scoperto</h2><div className="schede">{[...scoperti].reverse().slice(0, 8).map(s => <Scheda key={s.p.id} p={s.p} stato={COME[esito(s.prova)!]} />)}</div></section>}
      {profumi.length > 0 && <section><h2 className="t3">Profumi</h2><div className="schede">{profumi.map(p => <Scheda key={p.id} p={p} stato={provati.has(p.id) ? 'provato' : undefined} />)}</div></section>}
      <section>{(q || scoperti.length > 0) && note.length > 0 && <h2 className="t3">Ingredienti</h2>}
        {q && !note.length && !profumi.length && <p className="tenue">Nessun risultato per «{cerca}». Prova con un altro nome.</p>}
        <div className="fiori">{note.map((n, i) => { const u = miniNota(n.nome); return (
          <motion.div key={n.i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * .02, duration: .35, ease: DOLCE }}>
            <Link to={`/erbario/${encodeURIComponent(n.nome)}`}>{u ? <img src={u} alt="" loading="lazy" /> : <span className="vuota" />}<span className="nota-t">{n.nome}</span><span className="piccolo-testo tenue">{mie.has(n.i) ? 'già incontrato' : `${n.q.toLocaleString('it')} profumi`}</span></Link></motion.div>) })}</div>
      </section>
    </div>
  )
}

function Ventaglio({ foto, soci }: { foto: string; soci: { nome: string; url: string; su100: number }[] }) {
  const id = useIdPulito(), n = soci.length, tot = 156, gap = 4, sw = (tot - gap * (n - 1)) / n, cx = 200, cy = 352, ri = 220, ro = 350
  const pt = (r: number, a: number) => [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const, rad = (g: number) => g * Math.PI / 180
  return (
    <svg className="ventaglio" viewBox="0 0 860 704" role="img" aria-label={'Sta spesso con ' + soci.map(s => s.nome).join(', ')}>
      <defs><clipPath id={id + 'c'}><circle cx={cx} cy={cy} r="195" /></clipPath></defs>
      <motion.g initial={{ opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .9, ease: DOLCE }} style={{ transformOrigin: `${cx}px ${cy}px` }}><image href={foto} x={cx - 195} y={cy - 195} width="390" height="390" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}c)`} /></motion.g>
      {soci.map((s, i) => {
        const a0 = rad(-tot / 2 + i * (sw + gap)), a1 = a0 + rad(sw), am = (a0 + a1) / 2, [A, B, C, D] = [pt(ri, a0), pt(ro, a0), pt(ro, a1), pt(ri, a1)], m = pt((ri + ro) / 2, am), ly = pt(ro, am)[1], dy = Math.max(Math.abs(ly - 24 - cy), 0), dy2 = Math.abs(ly + 28 - cy), l = [cx + Math.sqrt(ro ** 2 - Math.min(dy, dy2) ** 2) + 18, ly]
        return (
          <Link key={s.nome} to={`/erbario/${encodeURIComponent(s.nome)}`} aria-label={s.nome}>
            <clipPath id={id + i}><path d={`M${A}L${B}A${ro} ${ro} 0 0 1 ${C}L${D}A${ri} ${ri} 0 0 0 ${A}Z`} /></clipPath>
            <motion.g initial={{ opacity: 0, rotate: -24 }} animate={{ opacity: 1, rotate: 0 }} transition={{ delay: .3 + i * .13, duration: .9, ease: DOLCE }} style={{ transformBox: 'view-box', transformOrigin: `${cx}px ${cy}px` }}>
              <g clipPath={`url(#${id}${i})`}><image className="spicchio" href={s.url} x={m[0] - 125} y={m[1] - 125} width="250" height="250" preserveAspectRatio="xMidYMid slice" /></g></motion.g>
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .9 + i * .13 }}><text x={l[0]} y={l[1]} className="vt">{maiuscola(s.nome)}</text><text x={l[0]} y={l[1] + 24} className="vp">{s.su100} volte su 100</text></motion.g>
          </Link>)
      })}
    </svg>
  )
}

export function Ingrediente() {
  const nome = useParams().nota ?? '', c = useDati(), largo = useLargo(), scoperti = unici(useScoperti()), [tutti, setTutti] = useState(false)
  const n = c.note.findIndex(x => x.nome === nome)
  const soci = useMemo(() => { if (n < 0) return []; const io = fotoNota(nome), v = new Set([io]); return insieme(c, n, 14).map(x => ({ ...x, nome: c.note[x.nota].nome, url: fotoNota(c.note[x.nota].nome)! })).filter(x => x.url && !v.has(x.url) && v.add(x.url)).slice(0, 4) }, [c, n, nome])
  if (n < 0) return <div className="pagina"><p>Questo ingrediente non è nel catalogo.</p><Link className="link" to="/erbario">Torna all'erbario</Link></div>
  const u = fotoNota(nome), k = chiaveNota(nome), cur = k && CURIOSITA[k], dove = doveSiSente(c, n), quanti = c.con[n].length
  const miei = scoperti.filter(s => s.p.tutte.includes(n)), ids = new Set(miei.map(s => s.p.id))
  const visti = new Set<string>(), altri = c.con[n].map(i => c.profumi[i]).filter(p => !ids.has(p.id)).sort((a, b) => b.negozi - a.negozi).filter(p => !visti.has(p.gruppo) && visti.add(p.gruppo))
  const altre = c.note[n].sfumature.filter(([f]) => f !== c.note[n].fam).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([f]) => c.famiglie[f]), dire = paroleDellaNota(c, n).slice(0, 4), muta = ricostruita(k)
  const intro = <><h1 className="t1">{maiuscola(nome)}</h1><p>Famiglia {c.note[n].fam >= 0 ? c.famiglie[c.note[n].fam] : 'non indicata'}{altre.length > 0 && `, con una sfumatura ${elenco(altre)}`}. È in {quanti.toLocaleString('it')} {quanti === 1 ? 'profumo' : 'profumi'} del catalogo{dove && `, ${dove}`}.</p>{cur && <p>{cur.testo}</p>}{muta && !/ricostru|laboratorio|altre molecole/.test(cur ? cur.testo : '') && <p>{muta}</p>}{dire.length > 0 && <p>Per descrivere questo odore puoi dire: {elenco(dire)}. <Link to="/parole">Cosa vogliono dire</Link></p>}</>
  return (
    <div className="ingrediente">
      {largo && u && soci.length > 1 ? <div className="pagina larga duo"><div>{intro}<p className="tenue">Nel ventaglio, gli ingredienti che lo accompagnano più spesso. Scegline uno per aprirlo.</p></div><Ventaglio key={nome} foto={u} soci={soci} /></div>
        : <>{u && <motion.img className="fiore" src={u} alt={nome} initial={{ scale: 1.08, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.1, ease: DOLCE }} />}<div className="pagina">{intro}
          {soci.length > 0 && <Entra><h2 className="t3">Sta spesso con</h2><div className="tondi">{soci.map(s => <Link key={s.nome} to={`/erbario/${encodeURIComponent(s.nome)}`}><img src={miniNota(s.nome)!} alt="" loading="lazy" /><span className="piccolo-testo">{s.nome}</span></Link>)}</div></Entra>}</div></>}
      <div className={'pagina' + (largo ? ' larga' : '')}>
        {miei.length > 0 && <Entra><h2 className="t3">Dove lo hai già sentito</h2><div className="schede">{miei.map(s => <Scheda key={s.p.id} p={s.p} stato={COME[esito(s.prova)!]} />)}</div></Entra>}
        {altri.length > 0 && <Entra><h2 className="t3">{miei.length ? 'Altri profumi' : 'Profumi'} con {nome}</h2>
          {tutti ? <><div className="schede">{altri.slice(0, 24).map(p => <Scheda key={p.id} p={p} />)}</div>{altri.length > 24 && <p className="tenue">Questi sono i 24 più facili da trovare, su {altri.length.toLocaleString('it')}.</p>}</>
            : <><p className="tenue">Sono nascosti perché non li hai ancora provati: sapere le note prima ti influenza.</p><Bottone onClick={() => setTutti(true)}>Mostrali lo stesso</Bottone></>}</Entra>}
      </div>
    </div>
  )
}
