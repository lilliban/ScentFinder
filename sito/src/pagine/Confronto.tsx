import { Link, useParams } from 'react-router'
import { motion } from 'motion/react'
import { comuni } from '../logica'
import { fotoNota, maiuscola, useDati, useScoperti } from '../contesto'
import { BoccettaStrati } from '../pezzi/Boccetta'
import { DOLCE, Entra, FotoProfumo } from '../pezzi/comuni'

const DOVE = ['appena spruzzato', 'nel cuore', 'sul fondo']
export function Confronto() {
  const { a, b } = useParams(), c = useDati(), scoperti = useScoperti(), x = c.per.get(a ?? ''), y = c.per.get(b ?? '')
  if (!x || !y || ![x, y].every(p => scoperti.some(s => s.p.id === p.id))) return <div className="pagina"><p>Puoi confrontare solo profumi che hai già provato e scoperto.</p><Link className="link" to="/erbario">Vai all'erbario</Link></div>
  const ins = comuni(c, x, y), strato = (n: number) => x.note.findIndex(s => s.includes(n)), visti = new Set<string>()
  const strati = [...ins].sort((m, n) => strato(m) - strato(n)).flatMap(n => { const nome = c.note[n].nome, url = fotoNota(nome); if (!url || visti.has(url)) return []; visti.add(url); return [{ nome, url, dove: DOVE[strato(n)] }] }).slice(0, 4)
  const fuori = ins.map(n => c.note[n].nome).filter(n => !strati.some(s => s.nome === n)), solo = (p: typeof x) => p.tutte.filter(n => !ins.includes(n)).map(n => c.note[n].nome).join(', ')
  return (
    <div className="pagina confronto">
      <h1 className="t2 centro">Cosa li lega</h1>
      <div className="due">{[x, y].map(p => <Link key={p.id} to={`/profumo/${encodeURIComponent(p.id)}`}><FotoProfumo p={p} /><span className="nota-t">{p.nome}</span><span className="piccolo-testo tenue">{p.marca}</span></Link>)}</div>
      {strati.length ? <div className="legame"><BoccettaStrati foto={strati} larga={190} />
        <ul className={'n' + strati.length}>{strati.map((s, i) => <motion.li key={s.nome} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .4 + (strati.length - 1 - i) * .18, duration: .6, ease: DOLCE }}><Link to={`/erbario/${encodeURIComponent(s.nome)}`}><span className="t3">{maiuscola(s.nome)}</span></Link>{s.dove && <span className="piccolo-testo tenue">{s.dove}</span>}</motion.li>)}</ul></div>
        : <p className="centro">{ins.length ? '' : 'Non hanno nessuna nota in comune.'}</p>}
      {fuori.length > 0 && <p className="tenue centro">In comune {strati.length ? 'anche ' : ''}{fuori.join(', ')}</p>}
      <Entra><h2 className="t3">Solo in {x.nome}</h2><p className="tenue">{solo(x) || 'niente'}</p></Entra><Entra><h2 className="t3">Solo in {y.nome}</h2><p className="tenue">{solo(y) || 'niente'}</p></Entra>
    </div>
  )
}
