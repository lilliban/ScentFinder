export interface Profumo {
  id: string; nome: string; marca: string; conc: string; anno: number | null; creatore: string | null; wiki: string | null
  /** [testa, cuore, fondo, senza strato]: indici in Catalogo.note */
  note: number[][]
  /** tutte le note, senza ripetizioni */
  tutte: number[]
  gruppo: string; negozi: number; fam: number; fam2: number | null
}
/** sfumature: [famiglia, peso], la somma fa 1. La vaniglia e' meta' ambrata e meta' gourmand. */
export interface Nota { nome: string; fam: number; sfumature: [number, number][] }
export type NotaGrezza = [string, number, [number, number][]?]
const nota = ([nome, fam, s]: NotaGrezza): Nota => ({ nome, fam, sfumature: s ?? (fam >= 0 ? [[fam, 1]] : []) })
export interface Catalogo {
  versione: string; famiglie: string[]; note: Nota[]; profumi: Profumo[]
  per: Map<string, Profumo>
  /** nota -> profumi che la usano */
  con: number[][]
}
export type Riga = [string, string, string, string, number | null, string | null, string | null, number[][], string, number, number, number | null]
export interface Grezzo { versione: string; famiglie: string[]; note: NotaGrezza[]; profumi: Riga[] }

export function costruisci(g: Grezzo): Catalogo {
  const con: number[][] = g.note.map(() => [])
  const profumi = g.profumi.map((r, i): Profumo => {
    const tutte = [...new Set(r[7].flat())]
    for (const n of tutte) con[n].push(i)
    return { id: r[0], nome: r[1], marca: r[2], conc: r[3], anno: r[4], creatore: r[5], wiki: r[6], note: r[7], tutte, gruppo: r[8], negozi: r[9], fam: r[10], fam2: r[11] }
  })
  return { versione: g.versione, famiglie: g.famiglie, note: g.note.map(nota), profumi, per: new Map(profumi.map(p => [p.id, p])), con }
}

/** Un profumo fuori dal catalogo femminile, con le sue note accanto: resta leggibile anche se il catalogo cambia. */
export interface Extra { riga: Riga; note: NotaGrezza[] }
export interface Altri { note: NotaGrezza[]; profumi: Riga[] }
export function estrai(a: Altri, r: Riga): Extra {
  const usate = [...new Set(r[7].flat())]
  return { riga: r.map((x, i) => i === 7 ? r[7].map(s => s.map(n => usate.indexOf(n))) : x) as Riga, note: usate.map(n => a.note[n]) }
}
export function incorpora(c: Catalogo, extra: Extra[]): Catalogo {
  const nuovi = extra.filter(e => !c.per.has(e.riga[0])); if (!nuovi.length) return c
  const note = [...c.note], con = c.con.map(x => [...x]), profumi = [...c.profumi], dove = new Map(note.map((n, i) => [n.nome, i]))
  for (const { riga: r, note: sue } of nuovi) {
    const idx = sue.map(x => { const nome = x[0]; let i = dove.get(nome); if (i === undefined) { i = note.length; note.push(nota(x)); con.push([]); dove.set(nome, i) } return i })
    const strati = r[7].map(s => s.map(n => idx[n])), tutte = [...new Set(strati.flat())]
    for (const n of tutte) con[n].push(profumi.length)
    profumi.push({ id: r[0], nome: r[1], marca: r[2], conc: r[3], anno: r[4], creatore: r[5], wiki: r[6], note: strati, tutte, gruppo: r[8], negozi: r[9], fam: r[10], fam2: r[11] })
  }
  return { ...c, note, con, profumi, per: new Map(profumi.map(p => [p.id, p])) }
}
export type Genere = 'donna' | 'uomo' | 'unisex' | '?'
export interface Novita extends Altri { aggiornato: string; info: ['uscita' | 'arrivo' | 'forse', number | null, Genere, string | null][] }
let novita: Promise<Novita> | null = null
export const caricaNovita = () => novita ??= fetch(import.meta.env.BASE_URL + 'dati/novita.json').then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Novita> }).catch(e => { novita = null; throw e })
/** [x0, y0, x1, y1, larghezza/altezza] in millesimi, chiarezza dello sfondo, 1 se va tagliata via la scatola */
export type Misura = [number, number, number, number, number, number, number]
/** gruppo -> [immagine, pagina del negozio da cui viene, dove sta la boccetta nella foto] */
export type Boccette = Record<string, [string, string, (Misura | null)?]>
export const caricaBoccette = (file: 'boccette' | 'boccette-altre') => fetch(`${import.meta.env.BASE_URL}dati/${file}.json`).then(r => r.ok ? r.json() as Promise<Boccette> : {}).catch(() => ({} as Boccette))
/** Le foto dei tuoi profumi restano sul telefono: la mensola compare subito. */
const MIE = 'boccette-mie'
export const fotoMie = (): Boccette => { try { return JSON.parse(localStorage.getItem(MIE) ?? '{}') } catch { return {} } }
export const ricordaMie = (b: Boccette, gruppi: string[]) => { const x = Object.fromEntries(gruppi.flatMap(g => b[g] ? [[g, b[g]]] : [])); if (Object.keys(x).length) try { localStorage.setItem(MIE, JSON.stringify(x)) } catch { /* senza spazio si ricaricano */ } }
let altri: Promise<Altri> | null = null
/** Tutti gli altri profumi: file grande, si scarica solo quando cerchi quelli che hai gia'. */
export const caricaAltri = () => altri ??= fetch(import.meta.env.BASE_URL + 'dati/altri.json').then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Altri> }).catch(e => { altri = null; throw e })

export interface Trovabile { id: string; nome: string; marca: string; gruppo: string; negozi: number }
const liscio = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, '')
/** Ricerca per nome e marca, senza badare ad accenti e apostrofi. Un solo risultato per profumo. */
export function cerca<T extends Trovabile>(x: T[], testo: string, quanti: number): T[] {
  const q = liscio(testo).trim(), parole = q.split(/\s+/).filter(Boolean); if (!parole.length) return []
  const r = new Map<string, { p: T; v: number }>()
  for (const p of x) {
    const n = liscio(p.nome), t = n + ' ' + liscio(p.marca); if (!parole.every(w => t.includes(w))) continue
    const v = (n === q ? 1000 : n.startsWith(q) ? 100 : 0) + Math.min(p.negozi, 90), a = r.get(p.gruppo)
    if (!a || v > a.v) r.set(p.gruppo, { p, v })
  }
  return [...r.values()].sort((a, b) => b.v - a.v).slice(0, quanti).map(x => x.p)
}

export async function carica(): Promise<Catalogo> {
  const r = await fetch(import.meta.env.BASE_URL + 'dati/profumi.json')
  if (!r.ok) throw new Error('Catalogo non disponibile (' + r.status + ')')
  return costruisci(await r.json())
}

const CONC: Record<string, string> = { 'eau-de-parfum': 'eau de parfum', 'eau-de-toilette': 'eau de toilette', 'eau-de-cologne': 'eau de cologne', extrait: 'extrait', parfum: 'parfum' }
export const concentrazione = (p: Profumo) => CONC[p.conc] ?? p.conc.replaceAll('-', ' ')
/** Le note da raccontare: prima quelle piu' riconoscibili, cioe' presenti in meno profumi, ma non rarissime. */
export const nomeNota = (c: Catalogo, n: number) => c.note[n].nome
