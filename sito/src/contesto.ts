import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { caricaNovita, type Catalogo, type Novita, type Profumo } from './dati'
import { rivelata, type Prova } from './logica'
import { adesso, useStato } from './memoria'
import dati from './foto.json'

export const Dati = createContext<Catalogo>(null!)
export const useDati = () => useContext(Dati)

export function useOra() {
  const [o, m] = useState(adesso)
  useEffect(() => { const t = setInterval(() => m(adesso()), 20_000); return () => clearInterval(t) }, [])
  return o
}
export function useLargo() {
  const q = useMemo(() => matchMedia('(min-width: 900px)'), []), [l, m] = useState(q.matches)
  useEffect(() => { const f = () => m(q.matches); q.addEventListener('change', f); return () => q.removeEventListener('change', f) }, [q])
  return l
}
export function useNovita(): { dati: Novita | null; errore: boolean } {
  const [dati, m] = useState<Novita | null>(null), [errore, e] = useState(false)
  useEffect(() => { let vivo = true; caricaNovita().then(x => vivo && m(x)).catch(() => vivo && e(true)); return () => { vivo = false } }, [])
  return { dati, errore }
}
export interface Provato { prova: Prova; p: Profumo }
/** Profumi votati di cui si possono gia' vedere note e storia. */
export function useScoperti(): Provato[] {
  const c = useDati(), { prove } = useStato(), ora = useOra()
  return useMemo(() => prove.filter(p => rivelata(p, ora)).flatMap(prova => { const p = c.per.get(prova.profumo); return p ? [{ prova, p }] : [] }), [c, prove, ora])
}

export interface Credito { autore: string; licenza: string; licenzaUrl?: string; pagina: string; ai?: boolean }
export const CREDITI = dati.foto as Record<string, Credito>
const NOTE = dati.note as Record<string, string>
const base = import.meta.env.BASE_URL + 'foto/'
export const urlFoto = (k: string) => `${base}${k}.webp`
export const fotoNota = (nome: string): string | null => NOTE[nome] ? urlFoto(NOTE[nome]) : null
export const chiaveNota = (nome: string) => NOTE[nome] as string | undefined

const FISSE: Record<string, number> = { 'dior/jadore': 5, 'chanel/cocomademoiselle': 6, 'givenchy/linterdit': 4, 'guerlain/mitsouko': 1 }
/** Boccetta illustrativa finche' non c'e' una foto vera: sempre la stessa per lo stesso profumo. */
export function segnaposto(gruppo: string) {
  let h = 0; for (const x of gruppo) h = (h * 31 + x.charCodeAt(0)) >>> 0
  return urlFoto('boccetta' + (FISSE[gruppo] ?? [1, 4, 5, 6][h % 4]))
}
export const maiuscola = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const orario = (t: number) => new Date(t).toLocaleTimeString('it', { hour: '2-digit', minute: '2-digit' })
export const elenco = (x: string[]) => x.length < 2 ? x.join('') : x.slice(0, -1).join(', ') + ' e ' + x[x.length - 1]
