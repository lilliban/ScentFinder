import { useId, type ReactNode } from 'react'
import { motion } from 'motion/react'

export const CORPO = 'M88 70C88 130 20 190 20 275C20 340 50 372 100 372C150 372 180 340 180 275C180 190 112 130 112 70Z'
const Tappo = ({ c }: { c: string }) => <g fill={c}><circle cx="100" cy="28" r="20" /><path d="M87 48H113V70H87Z" /></g>
export const useIdPulito = () => useId().replace(/\W/g, '')

/** La boccetta dell'app: il liquido sale fino a `livello` (0-1). */
export function Boccetta({ livello, larga, onda = false, durata = .6, tenue = false, tratto = 1.6 }: { livello: number; larga: number; onda?: boolean; durata?: number; tenue?: boolean; tratto?: number }) {
  const id = useIdPulito(), c = tenue ? '#8a8a8a' : '#0f0f0f'
  return (
    <svg width={larga} height={larga * 1.9} viewBox="0 0 200 380" aria-hidden="true">
      <defs><clipPath id={id}><path d={CORPO} /></clipPath></defs>
      <g clipPath={`url(#${id})`}>
        <motion.g initial={{ y: 385 }} animate={{ y: 385 - livello * 318 }} transition={{ duration: durata, ease: onda ? [.35, .05, .3, 1] : [.22, 1, .36, 1] }}>
          <motion.path d="M-200 8C-167 8 -133 -4 -100 8S-33 20 0 8S67 -4 100 8S167 20 200 8S267 -4 300 8S367 20 400 8V420H-200Z" fill={tenue ? '#c9c9c9' : c}
            animate={onda ? { x: [0, -200] } : undefined} transition={{ duration: 1.7, repeat: Infinity, ease: 'linear' }} />
        </motion.g>
      </g>
      <path d={CORPO} fill="none" stroke={c} strokeWidth={tratto} />
      <Tappo c={c} />
    </svg>
  )
}

/** Foto degli ingredienti a strati dentro la boccetta. */
export function BoccettaStrati({ foto, larga, children }: { foto: { url: string; nome: string }[]; larga: number; children?: ReactNode }) {
  const id = useIdPulito(), n = foto.length
  // La boccetta si allarga scendendo: il primo strato e' piu' alto per avere la stessa presenza.
  const testa = n === 1 ? 304 : n === 2 ? 180 : n === 3 ? 150 : 126, resto = n > 1 ? (304 - testa) / (n - 1) : 0
  return (
    <svg width={larga} height={larga * 1.9} viewBox="0 0 200 380" role="img" aria-label={'Boccetta con ' + foto.map(f => f.nome).join(', ')}>
      <defs><clipPath id={id}><path d={CORPO} /></clipPath></defs>
      <g clipPath={`url(#${id})`}>
        {foto.map((f, i) => {
          const y = i ? 70 + testa + resto * (i - 1) : 70, h = i ? resto : testa
          return (
            <motion.g key={f.url} initial={{ opacity: 0, y: -60 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: .15 + (n - 1 - i) * .18, duration: .7, ease: [.22, 1, .36, 1] }}>
              <svg x="0" y={y} width="200" height={h - (i < n - 1 ? 4 : 0)}><image href={f.url} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" /></svg>
            </motion.g>
          )
        })}
      </g>
      <path d={CORPO} fill="none" stroke="#0f0f0f" strokeWidth="1.4" />
      <Tappo c="#0f0f0f" />{children}
    </svg>
  )
}

const QUADRA = 'M50 1H80Q84 1 84 5V50H109Q129 50 129 70V155Q129 175 109 175H21Q1 175 1 155V70Q1 50 21 50H46V5Q46 1 50 1Z'
/** Boccetta di una famiglia, riempita con la foto fino a quanto piace. */
export function BoccettaFamiglia({ url, livello, ritardo }: { url: string; livello: number; ritardo: number }) {
  const id = useIdPulito(), h = 174 * livello
  return (
    <svg className="quadra" viewBox="0 0 130 176" aria-hidden="true">
      <defs>
        <clipPath id={id}><path d={QUADRA} /></clipPath>
        <clipPath id={id + 'l'}><motion.rect x="0" width="130" height="176" initial={{ y: 176 }} animate={{ y: 176 - h }} transition={{ delay: ritardo, duration: 1.1, ease: [.22, 1, .36, 1] }} /></clipPath>
      </defs>
      <g clipPath={`url(#${id})`}><g clipPath={`url(#${id}l)`}><image href={url || undefined} width="130" height="176" preserveAspectRatio="xMidYMid slice" /></g></g>
      <path d={QUADRA} fill="none" stroke="#0f0f0f" strokeWidth="1.2" />
    </svg>
  )
}
