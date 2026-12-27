import { useSyncExternalStore } from 'react'
import { CONFIG } from './firebase'
import { VUOTO, daSalvare, fondi, stessoStato, type Stato } from './fondi'
import { applica, azzera, in64, leggi, leggiFoto, mettiFoto, quandoCambia, scartaFoto } from './memoria'
import type { Servizio } from './servizio'

const emulatore = import.meta.env.DEV && import.meta.env.VITE_EMULATORE === '1'
/** Senza i dati del progetto il sito funziona come prima, solo sul dispositivo. */
export const conAccount = emulatore || !!CONFIG.apiKey

export interface Utente { uid: string; email: string }
export interface Nuvola { pronto: boolean; utente: Utente | null; fase: 'ferma' | 'salvo' | 'fatto' | 'errore'; ultimo: number | null; prima: boolean }
let n: Nuvola = { pronto: !conAccount, utente: null, fase: 'ferma', ultimo: null, prima: false }
const ascolta = new Set<() => void>()
const metti = (x: Partial<Nuvola>) => { n = { ...n, ...x }; ascolta.forEach(f => f()) }
export const useNuvola = () => useSyncExternalStore(f => { ascolta.add(f); return () => { ascolta.delete(f) } }, () => n)

let servizio: Promise<Servizio> | null = null
const apriServizio = () => servizio ??= import('./servizio').then(m => m.crea(CONFIG, emulatore)).catch(e => { servizio = null; throw e })

async function giro(s: Servizio, uid: string) {
  const letto = await s.leggi(uid), online = letto ?? VUOTO, qui = leggi()
  // Prima le foto, poi l'elenco: cosi' l'elenco non nomina mai una foto che non c'e'.
  for (const [g, f] of Object.entries(qui.foto)) if (f.t > (online.foto[g]?.t ?? 0)) {
    const b = f.via ? null : await leggiFoto(g)
    if (b) await s.mettiFoto(uid, g, await in64(b)); else if (f.via && online.foto[g]) await s.togliFoto(uid, g)
  }
  const unito = await s.aggiorna(uid, o => { const u = daSalvare(fondi(leggi(), o ?? VUOTO)); return o && stessoStato(u, o) ? null : u })
  for (const [g, f] of Object.entries(unito.foto)) if (f.t > (leggi().foto[g]?.t ?? 0)) {
    if (f.via) await scartaFoto(g)
    else { const d = await s.leggiFoto(uid, g); if (d?.startsWith('data:image/')) await mettiFoto(g, await (await fetch(d)).blob()) }
  }
  if (n.utente?.uid === uid) await applica(x => ({ ...fondi(x, unito), proprietario: uid }))
}

let corso: Promise<boolean> | null = null, ancora = false, timer = 0
/** true se tutto e' salvato online. */
export function sincronizza(): Promise<boolean> {
  if (corso) { ancora = true; return corso }
  const u = n.utente; if (!u) return Promise.resolve(false)
  metti({ fase: 'salvo' })
  corso = (async () => {
    try {
      const s = await apriServizio()
      do { ancora = false; await giro(s, u.uid) } while (ancora)
      metti({ fase: 'fatto', ultimo: Date.now() }); return true
    } catch (e) { console.warn('Sincronizzazione rimandata', e); metti({ fase: 'errore' }); return false }
    finally { corso = null }
  })()
  return corso
}

let avviata = false
export function avviaNuvola() {
  if (!conAccount || avviata) return
  avviata = true
  quandoCambia(() => { clearTimeout(timer); timer = window.setTimeout(sincronizza, 1200) })
  const torna = () => { if (document.visibilityState === 'visible' && n.utente) sincronizza() }
  addEventListener('online', torna); document.addEventListener('visibilitychange', torna)
  apriServizio().then(s => s.ascolta(async u => {
    if (!u) return metti({ pronto: true, utente: null, fase: 'ferma', prima: false })
    const di = leggi().proprietario
    if (di && di !== u.uid) {
      if (!confirm('Su questo dispositivo ci sono i voti di un altro account. Li tolgo da qui per entrare con questo? Quelli già sincronizzati restano nel loro account.')) { await s.esci(); return }
      await azzera()
    }
    metti({ pronto: true, utente: u, prima: leggi().proprietario !== u.uid })
    await sincronizza(); metti({ prima: false })
  })).catch(() => metti({ pronto: true }))
}

export const entra = async (email: string, parola: string) => (await apriServizio()).entra(email, parola)
export const registra = async (email: string, parola: string) => (await apriServizio()).registra(email, parola)
export const conGoogle = async () => (await apriServizio()).google()
export const reimposta = async (email: string) => (await apriServizio()).reimposta(email)
/** Esce solo se tutto e' al sicuro online, poi toglie i dati dal dispositivo. */
export async function esci(): Promise<boolean> {
  if (corso) await corso
  if (!await sincronizza()) return false
  clearTimeout(timer); await (await apriServizio()).esci(); await azzera(); return true
}
/** Cancella account e dati online. Sul dispositivo i voti restano. */
export async function elimina() {
  const u = n.utente; if (!u) return
  if (corso) await corso
  clearTimeout(timer); await (await apriServizio()).elimina(u.uid); await applica(s => ({ ...s, proprietario: null, senzaAccount: true }))
}

const ERRORI: Record<string, string> = {
  'auth/invalid-credential': 'Email o password non corrette.', 'auth/wrong-password': 'Email o password non corrette.', 'auth/user-not-found': 'Email o password non corrette.',
  'auth/email-already-in-use': 'C\'è già un account con questa email. Prova ad accedere.', 'auth/weak-password': 'Usa una password di almeno 8 caratteri.', 'auth/password-does-not-meet-requirements': 'Password troppo semplice: rendila più lunga.', 'auth/invalid-email': 'Controlla l\'indirizzo email.',
  'auth/too-many-requests': 'Troppi tentativi. Aspetta qualche minuto e riprova.', 'auth/network-request-failed': 'Manca la rete. Riprova quando sei online.', 'auth/popup-blocked': 'Il browser ha bloccato la finestra di Google. Consentila e riprova.',
  'auth/requires-recent-login': 'Per sicurezza esci, accedi di nuovo e riprova subito.', 'auth/operation-not-allowed': 'Questo tipo di accesso non è attivo nel progetto Firebase.', 'auth/unauthorized-domain': 'Questo indirizzo non è tra i domini autorizzati in Firebase.',
}
export function messaggio(e: unknown): string | null {
  const c = (e as { code?: string })?.code ?? ''
  return c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request' ? null : ERRORI[c] ?? 'Non ci sono riuscito. Riprova tra poco.'
}
export type { Stato }
