import { useSyncExternalStore } from 'react'
import { createStore, del, entries, get, set } from 'idb-keyval'
import type { Prova, Sento } from './logica'
import type { Extra } from './dati'
import { VUOTO, fondi, idMio, idRicordo, type Stato } from './fondi'

const magazzino = createStore('scentfinder', 'dati')
let stato = VUOTO, foto: Record<string, string> = {}
const ascolta = new Set<() => void>(), avvisa = () => ascolta.forEach(f => f())
const iscrivi = (f: () => void) => { ascolta.add(f); return () => { ascolta.delete(f) } }

export async function apri() {
  stato = { ...VUOTO, ...(await get<Stato>('stato', magazzino)) }
  if (stato.prove.length) stato = { ...stato, benvenuto: true }
  for (const [k, v] of await entries<string, Blob>(magazzino)) if (k.startsWith('foto:')) foto[k.slice(5)] = URL.createObjectURL(v)
  foto = { ...foto }
  const senza = Object.keys(foto).filter(k => !stato.foto[k]); if (senza.length) stato = { ...stato, foto: { ...stato.foto, ...Object.fromEntries(senza.map(k => [k, { t: 1 }])) } }
  // Chiede al browser di non cancellare i voti quando manca spazio.
  navigator.storage?.persist?.().catch(() => {})
}
export const useStato = () => useSyncExternalStore(iscrivi, () => stato)
export const useFoto = () => useSyncExternalStore(iscrivi, () => foto)
export const leggi = () => stato
/** Chi vuole sapere delle modifiche fatte qui, cioe' la sincronizzazione. */
let alCambio = () => {}
export const quandoCambia = (f: () => void) => { alCambio = f }
/** Applica cio' che arriva dall'account, senza farlo ripartire. */
export async function applica(f: (s: Stato) => Stato) { stato = f(stato); avvisa(); await set('stato', stato, magazzino) }
export async function cambia(f: (s: Stato) => Stato) { await applica(f); alCambio() }
export async function azzera() { for (const k of Object.keys(foto)) await del('foto:' + k, magazzino); foto = {}; await applica(() => VUOTO) }
export const cambiaProva = (id: string, f: (p: Prova) => Prova) => cambia(s => ({ ...s, prove: s.prove.map(p => p.id === id ? { ...f(p), agg: adesso() } : p) }))

/** Riduce la foto scattata in negozio e la tiene sul dispositivo; con un account la copia anche online. */
export async function salvaFoto(gruppo: string, file: Blob) {
  const im = await createImageBitmap(file), k = Math.min(1, 1000 / Math.max(im.width, im.height))
  const c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k
  c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height)
  const b = await new Promise<Blob>((si, no) => c.toBlob(x => x ? si(x) : no(new Error('Foto non leggibile')), 'image/webp', .85))
  await mettiFoto(gruppo, b); await cambia(s => ({ ...s, foto: { ...s.foto, [gruppo]: { t: adesso() } } }))
}
export async function mettiFoto(gruppo: string, b: Blob) { await set('foto:' + gruppo, b, magazzino); foto = { ...foto, [gruppo]: URL.createObjectURL(b) }; avvisa() }
export const leggiFoto = (gruppo: string) => get<Blob>('foto:' + gruppo, magazzino)
export async function togliFoto(gruppo: string) { await scartaFoto(gruppo); await cambia(s => ({ ...s, foto: { ...s.foto, [gruppo]: { t: adesso(), via: true } } })) }
export async function scartaFoto(gruppo: string) { await del('foto:' + gruppo, magazzino); const { [gruppo]: _, ...r } = foto; foto = r; avvisa() }

export const in64 = (b: Blob) => new Promise<string>((si, no) => { const r = new FileReader(); r.onload = () => si(r.result as string); r.onerror = no; r.readAsDataURL(b) })
export async function esporta(): Promise<Blob> {
  const f: Record<string, string> = {}
  for (const [k, v] of await entries<string, Blob>(magazzino)) if (k.startsWith('foto:')) f[k.slice(5)] = await in64(v)
  return new Blob([JSON.stringify({ app: 'scentfinder', stato, foto: f })], { type: 'application/json' })
}
/** Unisce una copia ai voti presenti: niente di quello che c'e' gia' viene cancellato. */
export async function importa(file: Blob) {
  const d = JSON.parse(await file.text()); if (d.app !== 'scentfinder' || !Array.isArray(d.stato?.prove)) throw new Error('non valido')
  for (const [k, v] of Object.entries(d.foto ?? {})) if (!foto[k] && String(v).startsWith('data:image/')) await salvaFoto(k, await (await fetch(String(v))).blob())
  const { foto: _, ...resto } = d.stato as Stato
  await cambia(s => ({ ...fondi(s, { ...VUOTO, ...resto }), benvenuto: true }))
}

type Piace = number
const conExtra = (s: Stato, id: string, e?: Extra) => e && !s.aggiunti.some(x => x.riga[0] === id) ? [...s.aggiunti, e] : s.aggiunti
/** Mette un profumo tra i tuoi, o ne cambia il voto. Il voto puo' arrivare dopo. Un vecchio ricordo dello stesso profumo non serve piu'. */
export const mettiMio = (profumo: string, gruppi: Set<string>, piace: Piace | null, extra?: Extra) => cambia(s => {
  const t = adesso(), voti: Prova['voti'] = piace ? { sei: { piace, quando: t } } : {}, c = s.prove.find(p => p.motivo === 'mio' && gruppi.has(p.profumo))
  const via = s.prove.filter(p => p.motivo === 'ricordo' && gruppi.has(p.profumo)), prove = s.prove.filter(p => !via.includes(p))
  return { ...s, proposta: s.proposta && gruppi.has(s.proposta.id) ? null : s.proposta, aggiunti: conExtra(s, profumo, extra), tolti: { ...s.tolti, ...Object.fromEntries(via.map(p => [p.id, t])) },
    prove: c ? prove.map(p => p === c ? { ...p, voti, agg: t } : p) : [...prove, { id: idMio(profumo), agg: t, profumo, motivo: 'mio', mio: true, inizio: t, dove: 'pelle', voti, vista: true }] }
})
/** Un profumo annusato in passato: voto a memoria, da verificare in negozio. */
export const mettiRicordo = (profumo: string, piace: Piace, extra?: Extra) => cambia(s => {
  const t = adesso(), id = idRicordo(profumo), voti = { sei: { piace, quando: t } }
  return { ...s, aggiunti: conExtra(s, profumo, extra), prove: s.prove.some(p => p.id === id) ? s.prove.map(p => p.id === id ? { ...p, voti, agg: t } : p) : [...s.prove, { id, agg: t, profumo, motivo: 'ricordo', inizio: t, dove: 'cartoncino', voti, vista: true }] }
})
/** Annusato di recente, col ricordo fresco: vale come una prova vera, gia' svelata. */
export interface Dettagli { dove?: Prova['dove']; sento?: Sento; impressioni?: string[]; appunti?: string }
export const mettiProvato = (profumo: string, piace: Piace, extra?: Extra, d: Dettagli = {}) => cambia(s => {
  const t = adesso(), p: Prova = { id: 'p' + t.toString(36), agg: t, profumo, motivo: 'scelto', inizio: t - 2 * 86_400_000, dove: d.dove ?? 'cartoncino', voti: { sei: { piace, quando: t, ...(d.sento && { sento: d.sento }) } }, vista: true, ...(d.impressioni && { impressioni: d.impressioni }), ...(d.appunti && { appunti: d.appunti }) }
  return { ...s, aggiunti: conExtra(s, profumo, extra), prove: [...s.prove, p].sort((a, b) => a.inizio - b.inizio) }
})
/** Ce l'hai sotto il naso adesso, ma non te l'ha proposto il sito: parte una prova normale. */
export async function iniziaProva(profumo: string, dove: Prova['dove'], extra?: Extra) {
  const t = adesso(), id = t.toString(36)
  await cambia(s => ({ ...s, proposta: s.proposta?.id === profumo ? null : s.proposta, aggiunti: conExtra(s, profumo, extra), prove: [...s.prove, { id, agg: t, profumo, motivo: 'scelto', inizio: t, dove, voti: {} }] }))
  return id
}
/** Il prossimo profumo lo scegli tu, dalle novita'. */
export const scegli = (profumo: string, extra?: Extra) => cambia(s => ({ ...s, proposta: { id: profumo, motivo: 'scelto' }, aggiunti: conExtra(s, profumo, extra), nonTrovati: s.nonTrovati.filter(x => x !== profumo) }))
export const togliMio = (id: string) => cambia(s => {
  const p = s.prove.find(x => x.id === id); if (!p) return s
  return p.motivo === 'mio' || p.motivo === 'ricordo' ? { ...s, prove: s.prove.filter(x => x !== p), aggiunti: s.aggiunti.filter(e => e.riga[0] !== p.profumo), tolti: { ...s.tolti, [p.id]: adesso() } } : { ...s, prove: s.prove.map(x => x === p ? { ...x, mio: false, agg: adesso() } : x) }
})

/** Orologio dell'app. In sviluppo si puo' spostare avanti per provare voti e rivelazione. */
export const adesso = () => Date.now() + (import.meta.env.DEV ? Number(sessionStorage.getItem('avanti') ?? 0) * 3_600_000 : 0)
