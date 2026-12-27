import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import type { Profumo } from '../dati'
import { DOPO, tappaAperta, type Prova } from '../logica'
import { useStato } from '../memoria'
import { useDati, useOra } from '../contesto'
import { Bottone, DOLCE, FotoProfumo } from './comuni'

const ics = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '')
const pulisci = (s: string) => s.replace(/([\\,;])/g, '\\$1')
/** Due appuntamenti con avviso, per il calendario del telefono: l'unico promemoria che suona anche a sito chiuso. */
export function calendario(prova: Prova, p: Pick<Profumo, 'nome' | 'marca'>, ora: number, sito: string) {
  const eventi = (['due', 'sei'] as const).filter(t => prova.inizio + DOPO[t] > ora).map(t => ['BEGIN:VEVENT', `UID:${prova.id}-${t}@scentfinder`, `DTSTAMP:${ics(ora)}`, `DTSTART:${ics(prova.inizio + DOPO[t])}`, `DTEND:${ics(prova.inizio + DOPO[t] + 600_000)}`,
    `SUMMARY:${pulisci(`Risenti ${p.nome} e votalo`)}`, `DESCRIPTION:${pulisci(`${p.marca}\\, ${prova.dove === 'pelle' ? 'sulla pelle' : 'sul cartoncino'}`).replace(/\\\\\\,/g, '\\,')}`, `URL:${sito}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Risenti il profumo', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'].join('\r\n'))
  return eventi.length ? ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ScentFinder//IT', ...eventi, 'END:VCALENDAR', ''].join('\r\n') : null
}
export function Ricordamelo({ prova, p }: { prova: Prova; p: Profumo }) {
  const ora = useOra(), testo = calendario(prova, p, ora, location.href.split('#')[0] + '#/vota/' + prova.id); if (!testo) return null
  const scarica = () => { const u = URL.createObjectURL(new Blob([testo], { type: 'text/calendar' })), a = document.createElement('a'); a.href = u; a.download = 'risenti-profumo.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 10_000) }
  return <Bottone onClick={scarica}>Ricordamelo nel calendario</Bottone>
}

/** Quando e' ora di risentire un profumo, il sito te lo chiede da solo, in qualunque pagina tu sia. */
export function Promemoria({ percorso }: { percorso: string }) {
  const c = useDati(), { prove } = useStato(), ora = useOra(), vai = useNavigate(), [dopo, setDopo] = useState<Set<string>>(new Set()), finestra = useRef<HTMLDivElement>(null)
  const x = /^\/(vota|test|accedi|porta)/.test(percorso) ? undefined : prove.map(prova => ({ prova, t: tappaAperta(prova, ora), p: c.per.get(prova.profumo) })).filter(x => x.t && x.t !== 'subito' && x.p && !dopo.has(x.prova.id + x.t)).at(-1)
  const k = x && x.prova.id + x.t, chiudi = () => k && setDopo(s => new Set(s).add(k))
  useEffect(() => { if (k) finestra.current?.focus() }, [k])
  return (
    <AnimatePresence>{x && x.p && (
      <motion.div className="velo-promemoria" key={k} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={chiudi} onKeyDown={e => e.key === 'Escape' && chiudi()}>
        <motion.div ref={finestra} tabIndex={-1} className="promemoria" role="dialog" aria-modal="true" aria-labelledby="prom" initial={{ y: 60 }} animate={{ y: 0 }} exit={{ y: 60 }} transition={{ duration: .5, ease: DOLCE }} onClick={e => e.stopPropagation()}>
          <FotoProfumo p={x.p} /><h2 id="prom" className="t2">Senti ancora {x.p.nome}?</h2><p className="tenue">Sono passate {x.t === 'due' ? 'circa due ore' : 'circa sei ore'}: annusalo e dimmi com’è adesso.</p>
          <Bottone pieno onClick={() => { chiudi(); vai('/vota/' + x.prova.id) }}>Vota adesso</Bottone><button className="link" onClick={chiudi}>Più tardi</button>
        </motion.div>
      </motion.div>)}</AnimatePresence>
  )
}
