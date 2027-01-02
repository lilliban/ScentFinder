import type { Extra } from './dati'
import type { Negozio } from './negozi'
import { TAPPE, type Prova } from './logica'

export interface Stato {
  versione: 1; prove: Prova[]; nonTrovati: string[]; proposta: { id: string; motivo: Prova['motivo'] } | null; aggiunti: Extra[]; benvenuto: boolean
  /** prove cancellate, con l'ora: senza, tornerebbero dall'altro dispositivo */
  tolti: Record<string, number>
  /** ultima modifica di ogni foto; via = tolta */
  foto: Record<string, { t: number; via?: boolean }>
  /** restano solo su questo dispositivo */
  proprietario: string | null; senzaAccount: boolean; novitaViste: number; negozio: Negozio | null
}
export const VUOTO: Stato = { versione: 1, prove: [], nonTrovati: [], proposta: null, aggiunti: [], benvenuto: false, tolti: {}, foto: {}, proprietario: null, senzaAccount: false, novitaViste: 0, negozio: null }

const ordine = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0
const uguali = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
/** Tra due versioni vince la piu' recente; a pari ora una scelta fissa, cosi' i dispositivi arrivano allo stesso risultato. */
const recente = <T,>(a: T, b: T, ta: number, tb: number): T => ta !== tb ? (ta > tb ? a : b) : JSON.stringify(a) >= JSON.stringify(b) ? a : b

function fondiProva(a: Prova, b: Prova): Prova {
  const ta = a.agg ?? 0, tb = b.agg ?? 0, r = recente(a, b, ta, tb), voti: Prova['voti'] = {}
  for (const t of TAPPE) { const x = a.voti[t], y = b.voti[t]; const v = x && y ? recente(x, y, x.quando, y.quando) : x ?? y; if (v) voti[t] = v }
  return { id: r.id, profumo: r.profumo, inizio: Math.min(a.inizio, b.inizio), dove: r.dove, motivo: r.motivo, voti, ...((a.vista || b.vista) && { vista: true }), ...(r.mio && { mio: true }), ...(r.amate?.length && { amate: r.amate }), ...(r.impressioni?.length && { impressioni: r.impressioni }), ...(r.appunti && { appunti: r.appunti }), ...(r.parole?.length && { parole: r.parole }), agg: Math.max(ta, tb) }
}
/** Un profumo "gia' tuo" ha sempre lo stesso id: aggiunto da due dispositivi resta uno solo. */
export const idMio = (profumo: string) => 'mio:' + profumo
export const idRicordo = (profumo: string) => 'ricordo:' + profumo
const sistemaId = (p: Prova): Prova => p.motivo === 'mio' && p.id !== idMio(p.profumo) ? { ...p, id: idMio(p.profumo) } : p

/** Unisce due stati. L'ordine non conta e ripeterlo non cambia nulla. Le parti locali vengono da `a`. */
export function fondi(a: Stato, b: Stato): Stato {
  const tolti = { ...a.tolti }; for (const [k, t] of Object.entries(b.tolti)) tolti[k] = Math.max(tolti[k] ?? 0, t)
  const per = new Map<string, Prova>()
  for (const x of [...a.prove, ...b.prove]) { const p = sistemaId(x), q = per.get(p.id); per.set(p.id, q ? fondiProva(q, p) : p) }
  const prove = [...per.values()].filter(p => !(tolti[p.id] >= (p.agg ?? 0) && tolti[p.id])).sort((x, y) => x.inizio - y.inizio || ordine(x.id, y.id))
  const foto = { ...a.foto }; for (const [k, v] of Object.entries(b.foto)) foto[k] = foto[k] ? recente(foto[k], v, foto[k].t, v.t) : v
  const provati = new Set(prove.map(p => p.profumo)), proposta = a.proposta && provati.has(a.proposta.id) ? null : a.proposta
  const usati = new Set([...provati, ...(proposta ? [proposta.id] : [])]), extra = new Map<string, Extra>()
  for (const e of [...a.aggiunti, ...b.aggiunti]) { const id = e.riga[0], q = extra.get(id); if (usati.has(id)) extra.set(id, q ? recente(q, e, 0, 0) : e) }
  const chiavi = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).sort(([x], [y]) => ordine(x, y)))
  return {
    versione: 1, prove, nonTrovati: [...new Set([...a.nonTrovati, ...b.nonTrovati])].sort(ordine), aggiunti: [...extra.values()].sort((x, y) => ordine(x.riga[0], y.riga[0])),
    benvenuto: a.benvenuto || b.benvenuto, tolti: chiavi(tolti), foto: chiavi(foto),
    proposta, proprietario: a.proprietario, senzaAccount: a.senzaAccount, novitaViste: a.novitaViste, negozio: a.negozio,
  }
}
/** Cio' che va online: senza le parti che riguardano solo il dispositivo. */
export const daSalvare = (s: Stato): Stato => ({ ...fondi({ ...s, proposta: null }, VUOTO), proprietario: null, senzaAccount: false, novitaViste: 0, negozio: null })
export const stessoStato = (a: Stato, b: Stato) => uguali(daSalvare(a), daSalvare(b))
