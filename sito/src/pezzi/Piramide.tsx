import { motion } from 'motion/react'
import type { Profumo } from '../dati'
import { fotoNota, useDati, useLargo } from '../contesto'
import { DOLCE } from './comuni'
import { BoccettaStrati } from './Boccetta'

const TITOLI = ['Appena spruzzato', 'Nel cuore', 'Sul fondo']
const testo = (x: string[], max: number) => x.length > max + 1 ? `${x.slice(0, max).join(', ')} e altre ${x.length - max}` : x.join(', ')

export function Piramide({ p, svela }: { p: Profumo; svela: boolean }) {
  const c = useDati(), largo = useLargo()
  const nomi = p.note.map(s => s.map(n => c.note[n].nome)), prime = new Set<string>()
  const strati = TITOLI.map((t, i) => {
    const con = nomi[i].filter(n => fotoNota(n)), url = con.map(n => fotoNota(n)!).find(u => !prime.has(u)) ?? null
    if (url) prime.add(url)
    return { t, note: nomi[i], url, i }
  })
  const anima = (i: number) => ({
    initial: { opacity: 0, filter: svela ? 'blur(26px)' : 'blur(0px)', y: svela ? 0 : 24 }, animate: { opacity: 1, filter: 'blur(0px)', y: 0 },
    transition: { delay: .25 + i * (svela ? .55 : .14), duration: svela ? 1.3 : .7, ease: DOLCE },
  })

  // Molte schede hanno le note ma non dicono in che momento si sentono: niente piramide inventata.
  if (strati.filter(s => s.note.length).length < 2) {
    const tutte = nomi.flat(), viste = new Set<string>()
    const foto = tutte.flatMap(nome => { const url = fotoNota(nome); if (!url || viste.has(url)) return []; viste.add(url); return [{ url, nome }] }).slice(0, 4)
    return (
      <motion.div className="senza-strati" {...anima(0)}>
        {foto.length > 0 && <BoccettaStrati foto={foto} larga={largo ? 250 : 170} />}
        <div><h2>Le sue note</h2><p className="tenue">{tutte.join(', ')}</p><p className="piccolo-testo tenue">Per questo profumo non sappiamo in che momento si sentono.</p></div>
      </motion.div>
    )
  }
  if (largo) {
    const H = [[0, 200], [212, 392], [404, 590]], hw = (y: number) => y * 290 / 590
    return (
      <div className="piramide-larga">
        {strati.map(({ t, note, url, i }) => {
          const [a, b] = H[i], w = 2 * hw(b), dx = hw(b) - hw(a), y = i ? 34 : 110, x = 290 + hw(a + y) + 14
          return (
            <div key={t} className="riga" style={{ height: b - a }}>
              <motion.div className="pezzo" style={{ left: 290 - hw(b), width: w, clipPath: `polygon(${dx}px 0, ${w - dx}px 0, 100% 100%, 0 100%)`, backgroundImage: url ? `url(${url})` : undefined }} {...anima(i)} />
              <motion.span className="filo" style={{ left: x, width: 610 - x, top: y }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: .6 + i * .3, duration: .6, ease: DOLCE }} />
              <motion.div className="dida" style={{ top: y - 16 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .9 + i * .3, duration: .5 }}><h2>{t}</h2><p className="tenue">{testo(note, 9) || 'non indicato'}</p></motion.div>
            </div>
          )
        })}
      </div>
    )
  }
  const bordo = (y: number) => (316 - .4 * y) / 366 * 100
  return (
    <div className="piramide">
      {strati.map(({ t, note, url, i }) => {
        const a = bordo(i * 166), b = bordo(i * 166 + 158), dx = (a - b) / (100 - b) * 100
        return (
          <div key={t} className="riga">
            <div className="dida" style={{ width: `calc(${b}% + ${i ? 0 : 6}%)` }}><h2>{t}</h2><p className="tenue">{testo(note, [6, 5, 3][i]) || 'non indicato'}</p></div>
            <motion.div className="pezzo" style={{ left: `${b}%`, clipPath: `polygon(${dx}% 0, 100% 0, 100% 100%, 0 100%)`, backgroundImage: url ? `url(${url})` : undefined }} {...anima(i)} />
          </div>
        )
      })}
    </div>
  )
}
