import { useContext, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import type { Profumo } from '../dati'
import { FotoNegozi } from '../contesto'
import { larghezza, posa } from './vetrina'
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

const rotte = new Set<string>(), pronte = new Set<string>()
const Sagoma = () => <svg className="sagoma" viewBox="0 0 200 380" aria-hidden="true"><path d="M88 70C88 130 20 190 20 275C20 340 50 372 100 372C150 372 180 340 180 275C180 190 112 130 112 70Z" /><circle cx="100" cy="28" r="20" /><path d="M87 48H113V70H87Z" /></svg>
/** La tua foto, altrimenti quella del negozio messa in posa come le altre. Mentre arriva, o se manca, si vede una sagoma: mai un vuoto, mai la boccetta di un altro. */
export function FotoProfumo({ p, className = '', grande = false }: { p: Pick<Profumo, 'nome' | 'gruppo'>; className?: string; grande?: boolean }) {
  const mia = useFoto()[p.gruppo], [foto, , m] = useContext(FotoNegozi)[p.gruppo] ?? [], [, rifai] = useState(0)
  if (mia) return <img className={`boccia vera ${className}`} src={mia} alt={`La boccetta di ${p.nome}`} />
  const src = foto && !rotte.has(foto) ? foto.replace(/width=\d+/, 'width=' + larghezza(m, grande ? 640 : 320)) : null
  return (
    <span className={`boccia vetrina ${className}`} role="img" aria-label={src ? `La boccetta di ${p.nome}` : `Foto di ${p.nome} non ancora trovata`}>
      {(!src || !pronte.has(src)) && <Sagoma />}
      {src && <img key={src} className={(m ? 'posa' : 'intera') + (pronte.has(src) ? ' pronta' : '')} style={m ? posa(m) : undefined} src={src} alt="" loading={grande ? undefined : 'lazy'} decoding="async" crossOrigin={src.includes('cdn.shopify.com') ? 'anonymous' : undefined} referrerPolicy="no-referrer"
        onLoad={() => { pronte.add(src); rifai(x => x + 1) }} onError={() => { rotte.add(foto!); rifai(x => x + 1) }} />}
    </span>
  )
}
/** Da dove viene la foto. */
export function FonteFoto({ p }: { p: Pick<Profumo, 'gruppo'> }) {
  const mia = useFoto()[p.gruppo], x = useContext(FotoNegozi)[p.gruppo]
  return mia || !x ? null : <a className="piccolo-testo tenue" href={x[1]} target="_blank" rel="noreferrer">Foto di {new URL(x[1]).hostname.replace(/^www\./, '')}</a>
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
