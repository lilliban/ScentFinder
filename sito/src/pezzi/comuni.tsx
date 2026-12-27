import { useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import type { Profumo } from '../dati'
import { segnaposto } from '../contesto'
import { salvaFoto, togliFoto, useFoto } from '../memoria'

export const DOLCE = [.22, 1, .36, 1] as const

/** Bottone bianco che si riempie di nero dal basso, come una boccetta. */
export function Bottone({ pieno = false, children, onClick, piccolo, premuto, disabled, invia }: { pieno?: boolean; children: ReactNode; onClick?: () => void; piccolo?: boolean; premuto?: boolean; disabled?: boolean; invia?: boolean }) {
  return (
    <motion.button type={invia ? 'submit' : 'button'} className={'bottone' + (pieno ? ' pieno' : '') + (piccolo ? ' piccolo' : '')} onClick={onClick} disabled={disabled} aria-pressed={premuto} whileTap={{ scale: .97 }}>
      <span className="liquido" aria-hidden="true" /><span className="testo">{children}</span>
    </motion.button>
  )
}

export function FotoProfumo({ p, className = '' }: { p: Pick<Profumo, 'nome' | 'gruppo'>; className?: string }) {
  const f = useFoto()[p.gruppo]
  return <img className={`boccia ${f ? 'vera' : ''} ${className}`} src={f ?? segnaposto(p.gruppo)} alt={f ? `La boccetta di ${p.nome}` : ''} />
}

export function ScattaFoto({ p }: { p: Pick<Profumo, 'nome' | 'gruppo'> }) {
  const f = useFoto()[p.gruppo], r = useRef<HTMLInputElement>(null), [errore, setErrore] = useState(false)
  return (
    <div className="scatta">
      <input ref={r} type="file" accept="image/*" capture="environment" hidden onChange={async e => {
        const x = e.target.files?.[0]; e.target.value = ''; if (!x) return
        try { await salvaFoto(p.gruppo, x); setErrore(false) } catch { setErrore(true) }
      }} />
      {f ? <button className="link" onClick={() => togliFoto(p.gruppo)}>Togli la tua foto</button>
        : <button className="link" onClick={() => r.current?.click()}>Fotografa la boccetta vera</button>}
      {errore && <p className="piccolo-testo" role="alert">Non riesco a leggere questa foto. Prova con un'altra.</p>}
    </div>
  )
}

export function Scheda({ p, stato, verso }: { p: Profumo; stato?: string; verso?: string }) {
  return (
    <Link className="scheda" to={verso ?? `/profumo/${encodeURIComponent(p.id)}`}>
      <FotoProfumo p={p} /><span className="nota-t">{p.nome}</span><span className="piccolo-testo tenue">{p.marca}</span>{stato && <span className="piccolo-testo">{stato}</span>}
    </Link>
  )
}

/** Compare quando entra nello schermo, una volta sola. */
export const Entra = ({ children, className, ritardo = 0 }: { children: ReactNode; className?: string; ritardo?: number }) => (
  <motion.section className={className} initial={{ y: 28 }} whileInView={{ y: 0 }} viewport={{ once: true }} transition={{ duration: .6, ease: DOLCE, delay: ritardo }}>{children}</motion.section>
)
