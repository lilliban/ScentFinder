import type { Catalogo, Profumo } from './dati'
import { spiega } from './parole'

export type Tappa = 'subito' | 'due' | 'sei'
export type Dove = 'pelle' | 'cartoncino'
export type Sento = 'si' | 'appena' | 'no'
/** da 1 a 5, anche con il mezzo punto */
export interface Voto { piace: number; sento?: Sento; commento?: { tipo: 'bene' | 'male' | 'nessuno'; testo: string }; /** chiavi di PAROLE: cosa sente in quel momento */ parole?: string[]; quando: number }
/** mio: lo avevi gia', quindi niente prova alla cieca. scelto: preso dalle novita'.
 *  ricordo: annusato in passato, voto incerto. riascolto: la prova vera di un ricordo. */
export type Motivo = 'scoperta' | 'riprova' | 'affine' | 'mio' | 'scelto' | 'ricordo' | 'riascolto'
export interface Prova { id: string; profumo: string; inizio: number; dove: Dove; motivo: Motivo; voti: Partial<Record<Tappa, Voto>>; vista?: boolean; mio?: boolean; /** note che ha detto di amare in questo profumo */ amate?: string[]; /** chiavi di IMPRESSIONI */ impressioni?: string[]; appunti?: string; /** chiavi di PAROLE aggiunte dopo, sul profumo intero */ parole?: string[]; /** ultima modifica */ agg?: number }

const ORA = 3_600_000
export const TAPPE: Tappa[] = ['subito', 'due', 'sei']
export const DOPO: Record<Tappa, number> = { subito: 0, due: 2 * ORA, sei: 6 * ORA }
export const NOME_TAPPA: Record<Tappa, string> = { subito: 'Appena spruzzato', due: 'Dopo 2 ore', sei: 'Dopo 6 ore' }
export const MAX_AL_GIORNO = 3

/** Le 9 del mattino dopo la prova: prima, note e storia restano nascoste. */
export function rivelazione(p: Prova) { const d = new Date(p.inizio); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return d.getTime() }
const votata = (p: Prova) => TAPPE.some(t => p.voti[t])
export const rivelata = (p: Prova, ora: number) => p.motivo === 'mio' || p.motivo !== 'ricordo' && votata(p) && ora >= rivelazione(p)

/** Quale voto si puo' dare adesso. Dopo la rivelazione non si vota piu': il giudizio sarebbe influenzato. */
export function tappaAperta(p: Prova, ora: number): Tappa | null {
  if (p.motivo === 'ricordo' || rivelata(p, ora)) return null
  const e = ora - p.inizio
  const t: Tappa = e < 1.75 * ORA ? 'subito' : e < 5.5 * ORA ? 'due' : 'sei'
  return p.voti[t] ? null : t
}

const PESO: Record<Tappa, number> = { subito: 1, due: 1.5, sei: 2 }   // conta di piu' come diventa col tempo
/** Da -1 (per niente) a 1 (lo adoro). null se non c'e' ancora un voto. */
export function giudizio(p: Prova): number | null {
  let s = 0, w = 0, extra = 0
  for (const t of TAPPE) {
    const v = p.voti[t]; if (!v) continue
    s += PESO[t] * (v.piace - 3) / 2; w += PESO[t]
    if (v.commento?.tipo === 'bene') extra += .1
    if (v.commento?.tipo === 'male') extra -= .1
  }
  return w ? Math.max(-1, Math.min(1, s / w + extra)) : null
}
export const esito = (p: Prova): 'piace' | 'nonpiace' | 'neutro' | null => {
  const g = giudizio(p); return g === null ? null : g >= .25 ? 'piace' : g <= -.25 ? 'nonpiace' : 'neutro'
}

export interface StatoFamiglia { prove: number; piaciuti: number; bocciati: number; media: number; ultima: number; ultimaBocciata: boolean; stato: 'nuova' | 'normale' | 'meno' | 'esclusa' }
/** Regole decise insieme: dopo 3 bocciature la famiglia esce sempre meno, dopo 20 e' "non mi piace". */
export function famiglie(c: Catalogo, prove: Prova[]): StatoFamiglia[] {
  const r: StatoFamiglia[] = c.famiglie.map(() => ({ prove: 0, piaciuti: 0, bocciati: 0, media: 0, ultima: -1, ultimaBocciata: false, stato: 'nuova' }))
  prove.forEach((p, i) => {
    if (p.motivo === 'ricordo') return   // troppo incerto per giudicare una famiglia
    const q = c.per.get(p.profumo), g = giudizio(p); if (!q || g === null) return
    const f = r[q.fam], e = esito(p)
    f.media = (f.media * f.prove + g) / (f.prove + 1); f.prove++
    if (e === 'piace') f.piaciuti++
    if (e === 'nonpiace') f.bocciati++
    f.ultima = i; f.ultimaBocciata = e === 'nonpiace'
  })
  for (const f of r) if (f.prove) { const n = f.bocciati - f.piaciuti; f.stato = n >= 20 ? 'esclusa' : n >= 3 ? 'meno' : 'normale' }
  return r
}
export const freno = (f: StatoFamiglia) => f.stato === 'esclusa' ? 0 : f.stato === 'meno' ? 0.6 ** (f.bocciati - f.piaciuti - 1) : 1

const gruppo = (c: Catalogo, p: Prova) => c.per.get(p.profumo)?.gruppo
/** I ricordi ancora da verificare: spariscono quando il profumo viene provato davvero o diventa tuo. */
export function daRiascoltare(c: Catalogo, prove: Prova[]) {
  const veri = new Set(prove.filter(p => p.motivo !== 'ricordo' && (p.mio || votata(p))).map(p => gruppo(c, p)))
  return prove.filter(p => p.motivo === 'ricordo' && c.per.has(p.profumo) && !veri.has(gruppo(c, p)))
}
/** [chiave, testo, chiave che la esclude] */
export const IMPRESSIONI: [string, string, string?][] = [['dolce', 'Troppo dolce', 'aspro'], ['aspro', 'Troppo aspro', 'dolce'], ['forte', 'Troppo forte'], ['nausea', 'Mi nausea'], ['testa', 'Mi fa venire mal di testa', 'notesta'], ['notesta', 'Niente mal di testa', 'testa'], ['dura', 'Dura tantissimo', 'presto'], ['presto', 'Sparisce presto', 'dura'], ['vestiti', 'Resta sui vestiti']]
const DOLCE: Record<string, number> = { gourmand: 1, fruttata: .4, ambrata: .3 }
const dolceNota = (c: Catalogo, n: number) => c.note[n].sfumature.reduce((t, [f, w]) => t + w * (DOLCE[c.famiglie[f]] ?? 0), 0)
/** Quanta parte del profumo e' dolce, da 0 a 1. Agrumi, legni, spezie e note verdi la abbassano. */
export const dolcezza = (c: Catalogo, p: Profumo) => p.tutte.length ? p.tutte.reduce((t, n) => t + dolceNota(c, n), 0) / p.tutte.length : 0
/** Entro quali limiti di dolcezza stare, imparati da "troppo dolce" e "troppo aspro". */
export function limiti(c: Catalogo, prove: Prova[]) {
  const di = (k: string) => { const x = prove.filter(p => p.impressioni?.includes(k)).flatMap(p => { const q = c.per.get(p.profumo); return q ? [dolcezza(c, q)] : [] }); return x.length ? x.reduce((a, b) => a + b, 0) / x.length : null }
  const max = di('dolce'), min = di('aspro'); return { max: max === null ? 1 : max * .65, min: min === null ? 0 : min * 1.35 }
}
/** Note che ritornano in almeno due profumi che danno mal di testa e in nessuno di quelli che non lo danno. Una coincidenza da tenere d'occhio, non una causa. */
export function noteMalDiTesta(c: Catalogo, prove: Prova[]) {
  const di = (k: string) => prove.filter(p => p.impressioni?.includes(k)).flatMap(p => c.per.get(p.profumo)?.tutte ?? []), k = new Map<number, number>(), ok = new Set(di('notesta'))
  for (const n of di('testa')) k.set(n, (k.get(n) ?? 0) + 1)
  return [...k].filter(([n, q]) => q > 1 && !ok.has(n)).sort((a, b) => b[1] - a[1]).map(([n]) => n)
}
/** Che parte del profumo si sente a ogni voto. Righe: momento. Colonne: testa, cuore, fondo, note senza posizione.
 *  La testa svanisce presto, il cuore esce dopo un paio d'ore, il fondo resta anche il giorno dopo. */
const FASE: Record<Tappa, number[]> = { subito: [1, .5, .15, .6], due: [.15, 1, .5, .7], sei: [0, .45, 1, .7] }
const PESO_RICORDO = .35, PESO_AMATA = 1.5, PESO_PAROLA = .8
/** Un giudizio dato a memoria riguarda il profumo intero, non un momento. */
const intero = (p: Prova) => p.motivo === 'mio' || p.motivo === 'ricordo' || p.id.startsWith('p')
/** Il giudizio su una nota: [quanto piace, quanto ci si puo' fidare]. Conta il voto dato quando quella nota si sentiva davvero. */
function suNota(p: Prova, q: Profumo, n: number): [number, number] {
  const g = giudizio(p); if (g === null) return [0, 0]
  if (intero(p)) return [g, p.motivo === 'ricordo' ? PESO_RICORDO : 1]
  const strati = [0, 1, 2, 3].filter(i => q.note[i]?.includes(n)); let s = 0, w = 0
  for (const t of TAPPE) { const v = p.voti[t]; if (!v) continue; const x = PESO[t] * Math.max(...strati.map(i => FASE[t][i])); s += x * ((v.piace - 3) / 2 + (v.commento?.tipo === 'bene' ? .1 : v.commento?.tipo === 'male' ? -.1 : 0)); w += x }
  return w ? [s / w, w / 3] : [0, 0]
}
/** Le parole usate per descriverlo, momento per momento, con quanto piaceva in quel momento. */
export function paroleDette(p: Prova): { tappa: Tappa | null; parole: string[]; g: number | null }[] {
  const x = TAPPE.flatMap(t => { const v = p.voti[t]; return v?.parole?.length ? [{ tappa: t as Tappa | null, parole: v.parole, g: (v.piace - 3) / 2 as number | null }] : [] })
  return p.parole?.length ? [...x, { tappa: null, parole: p.parole, g: giudizio(p) }] : x
}
/** Le parole che tornano nei profumi che piacciono (segno 1) o che non convincono (segno -1): almeno due profumi, e non in entrambi i casi. */
export function paroleRicorrenti(prove: Prova[], segno: 1 | -1) {
  const k = new Map<string, number>()
  for (const p of prove) for (const [w, v] of new Map(paroleDette(p).flatMap(d => d.g === null ? [] : d.parole.map(w => [w, d.g!] as const)))) if (v * segno >= .25) k.set(w, (k.get(w) ?? 0) + 1); else if (v * segno <= -.25) k.set(w, (k.get(w) ?? 0) - 1)
  return [...k].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).map(([w]) => w)
}
/** Di quanto cambia il voto tra l'inizio e le ore dopo, in media. null finche' i profumi seguiti nel tempo sono meno di tre. */
export function cambioNelTempo(prove: Prova[]): number | null {
  const x = prove.flatMap(p => { const a = p.voti.subito, b = p.voti.sei ?? p.voti.due; return a && b ? [b.piace - a.piace] : [] })
  return x.length < 3 ? null : x.reduce((s, y) => s + y, 0) / x.length
}
/** Ogni nota con quanto pesa: voti veri, ricordi (poco), note toccate a mano (molto), parole usate per descriverlo. */
function* segnali(c: Catalogo, prove: Prova[]): Generator<{ n: number; g: number; w: number; p: Prova; amata: boolean }> {
  const ricordi = new Set(daRiascoltare(c, prove))
  for (const p of prove) {
    const q = c.per.get(p.profumo); if (!q || p.motivo === 'ricordo' && !ricordi.has(p)) continue
    for (const n of q.tutte) {
      const [x, w] = suNota(p, q, n); if (w) yield { n, g: x, w, p, amata: false }
      if (p.amate?.includes(c.note[n].nome)) yield { n, g: 1, w: PESO_AMATA, p, amata: true }
    }
    // Se dice "cipriato" e gli piace, il merito va alle note che danno la cipria piu' che alle altre.
    for (const d of paroleDette(p)) { const g = d.g; if (g === null || Math.abs(g) < .2) continue
      for (const k of d.parole) { const x = spiega(c, q, k); for (const n of x) yield { n, g, w: (p.motivo === 'ricordo' ? PESO_RICORDO : 1) * PESO_PAROLA / Math.sqrt(x.length), p, amata: false } } }
  }
}
/** Il profumo come miscela di famiglie, sfumature comprese. Le note rare contano piu' di quelle che stanno ovunque. */
const profili = new WeakMap<Profumo, number[]>()
export function profilo(c: Catalogo, p: Profumo) {
  let v = profili.get(p); if (v) return v
  v = c.famiglie.map(() => 0); for (const n of p.tutte) for (const [f, w] of c.note[n].sfumature) v[f] += w * (rarita(c, n) + .3)
  const t = v.reduce((a, b) => a + b, 0) || 1; v = v.map(x => x / t); profili.set(p, v); return v
}
/** Quanto piacciono le famiglie guardando tutte le sfumature di tutte le note, da -1 a 1. */
export function gustoFamiglie(c: Catalogo, prove: Prova[]) {
  const s = c.famiglie.map(() => 0), w = c.famiglie.map(() => 0)
  for (const x of segnali(c, prove)) for (const [f, y] of c.note[x.n].sfumature) { s[f] += x.g * x.w * y; w[f] += x.w * y }
  return s.map((x, f) => x / (w[f] + 3))
}
export interface NotaAmata { nome: string; v: number; piace: number; su: number; amata: boolean }
/** Le note che ritornano nei profumi che piacciono. `chiave` unisce le varianti (vaniglia, vaniglia bourbon).
 *  Una nota sola in un profumo solo non dice niente: servono due profumi, oppure che tu l'abbia indicata. */
export function noteAmate(c: Catalogo, prove: Prova[], chiave: (nome: string) => string): NotaAmata[] {
  const k = new Map<string, { s: number; w: number; r: number; nomi: Map<string, number>; si: Set<string>; tutti: Set<string>; amata: boolean }>()
  for (const { n, g, w, p, amata } of segnali(c, prove)) {
    const nome = c.note[n].nome, id = chiave(nome), x = k.get(id) ?? { s: 0, w: 0, r: 0, nomi: new Map(), si: new Set(), tutti: new Set(), amata: false }
    x.s += g * w; x.w += w; x.r = Math.max(x.r, rarita(c, n)); x.amata ||= amata; x.nomi.set(nome, (x.nomi.get(nome) ?? 0) + 1); x.tutti.add(p.profumo); if (g >= .25) x.si.add(p.profumo); k.set(id, x)
  }
  return [...k.values()].filter(x => x.tutti.size > 1 || x.amata)
    .map(x => ({ nome: [...x.nomi].sort((a, b) => b[1] - a[1])[0][0], v: x.s / (x.w + 1.5) * Math.sqrt(x.r), piace: x.si.size, su: x.tutti.size, amata: x.amata })).sort((a, b) => b.v - a.v)
}
/** Quanto piace ogni nota, prudente quando i dati sono pochi. */
function gustoNote(c: Catalogo, prove: Prova[]) {
  const s = new Map<number, [number, number]>()
  for (const { n, g, w } of segnali(c, prove)) { const v = s.get(n) ?? [0, 0]; v[0] += g * w; v[1] += w; s.set(n, v) }
  return new Map([...s].map(([n, [t, k]]) => [n, t / (k + 2)]))
}
function rarita(c: Catalogo, n: number) { return Math.log((c.profumi.length + 1) / (c.con[n].length + 1)) }

function pesca<T>(x: T[], peso: (t: T) => number, caso: () => number): T {
  const w = x.map(peso), tot = w.reduce((a, b) => a + b, 0); let r = caso() * tot
  for (let i = 0; i < x.length; i++) { r -= w[i]; if (r <= 0) return x[i] }
  return x[x.length - 1]
}

export function prossimo(c: Catalogo, tutte: Prova[], nonTrovati: string[], caso: () => number = Math.random, qui: (p: Profumo) => boolean = () => true): { profumo: Profumo; motivo: Motivo } | null {
  const prove = tutte.filter(p => p.motivo !== 'ricordo'), ricordi = daRiascoltare(c, tutte)
  const fatti = new Set(tutte.map(p => c.per.get(p.profumo)?.gruppo)), no = new Set(nonTrovati.map(i => c.per.get(i)?.gruppo))
  const fam = famiglie(c, prove), i = prove.length
  // Chi compra un profumo sceglie quasi sempre cio' che gia' conosce: quelli tuoi riducono poco l'esplorazione.
  const miei = prove.filter(p => p.motivo === 'mio').length, esperienza = i - miei * 2 / 3
  // Un ricordo ogni tre prove: abbastanza per verificarlo, senza rubare spazio alle scoperte.
  const test = prove.filter(p => p.motivo !== 'mio'), aspetta = ricordi.map(p => c.per.get(p.profumo)!).filter(p => !no.has(p.gruppo) && qui(p))
  if (aspetta.length && test.length - 1 - test.findLastIndex(p => p.motivo === 'riascolto') >= 2) return { profumo: aspetta.sort((a, b) => b.negozi - a.negozi)[0], motivo: 'riascolto' }
  // Prima i profumi presenti in tanti negozi; si allarga solo quando finiscono.
  let pool: Profumo[] = []
  for (const min of [5, 3, 1]) {
    pool = c.profumi.filter(p => p.negozi >= min && qui(p) && !fatti.has(p.gruppo) && !no.has(p.gruppo) && freno(fam[p.fam]) > 0)
    if (pool.length >= 20) break
  }
  if (!pool.length) return null
  const trovabile = (p: Profumo) => Math.log(1 + p.negozi)
  const in_ = (f: number) => pool.filter(p => p.fam === f)

  // Una famiglia bocciata si riprova dopo 2-3 profumi di stacco.
  const ferma = (f: number) => fam[f].ultimaBocciata && i - 1 - fam[f].ultima < 2
  const daRiprovare = fam.map((f, k) => ({ f, k, stacco: i - 1 - f.ultima }))
    .filter(({ f, k, stacco }) => f.ultimaBocciata && f.stato === 'normale' && stacco >= 2 && in_(k).length)
    .sort((a, b) => b.stacco - a.stacco)[0]
  if (daRiprovare && (daRiprovare.stacco >= 3 || caso() < .5)) return { profumo: pesca(in_(daRiprovare.k), trovabile, caso), motivo: 'riprova' }

  const libere = pool.filter(p => !ferma(p.fam)), base = libere.length ? libere : pool
  // Esplorazione: tanta all'inizio, poi sempre meno, ma mai zero.
  if (caso() < Math.max(.2, 1 - esperienza * .15)) {
    const presenti = [...new Set(base.map(p => p.fam))]
    const f = pesca(presenti, k => freno(fam[k]) / (1 + fam[k].prove) ** 2, caso)
    return { profumo: pesca(base.filter(p => p.fam === f), trovabile, caso), motivo: 'scoperta' }
  }
  const gn = gustoNote(c, tutte), gf = gustoFamiglie(c, tutte), lim = limiti(c, prove), male = new Set(noteMalDiTesta(c, prove))
  const voto = (p: Profumo) => {
    let s = 0, w = 0
    for (const n of p.tutte) { const r = rarita(c, n); s += r * (gn.get(n) ?? 0); w += r }
    // "Troppo dolce" non boccia la vaniglia: allontana solo i profumi dove niente la bilancia.
    const d = dolcezza(c, p), fuori = Math.max(0, d - lim.max) + Math.max(0, lim.min - d)
    return (w ? s / w : 0) + .6 * profilo(c, p).reduce((t, x, f) => t + x * gf[f], 0) - 3 * fuori - (p.tutte.some(n => male.has(n)) ? .3 : 0)
  }
  const migliori = base.map(p => ({ p, v: voto(p) })).sort((a, b) => b.v - a.v).slice(0, 15)
  return { profumo: pesca(migliori, ({ p }) => trovabile(p) * freno(fam[p.fam]), caso).p, motivo: 'affine' }
}

/** v: note in comune. aria: quanto si somigliano le miscele di famiglie, da 0 a 1. */
export interface Vicino { p: Profumo; comuni: number[]; v: number; aria: number }
export function aria(c: Catalogo, a: Profumo, b: Profumo) { const x = profilo(c, a), y = profilo(c, b), m = (z: number[]) => Math.sqrt(z.reduce((t, q) => t + q * q, 0)) || 1; return x.reduce((t, q, i) => t + q * y[i], 0) / m(x) / m(y) }
function somiglianza(c: Catalogo, a: Profumo, b: Profumo): Vicino {
  const sb = new Set(b.tutte), comuni = a.tutte.filter(n => sb.has(n)), w = (x: number[]) => x.reduce((t, n) => t + rarita(c, n), 0)
  const wc = w(comuni)
  return { p: b, comuni, v: wc / (w(a.tutte) + w(b.tutte) - wc || 1), aria: aria(c, a, b) }
}
export const comuni = (c: Catalogo, a: Profumo, b: Profumo) => somiglianza(c, a, b).comuni

export function simili(c: Catalogo, a: Profumo, quanti: number, provati: Set<string>): Vicino[] {
  const visti = new Set([a.gruppo]), r: Vicino[] = []
  const tutti = c.profumi.filter(p => (p.negozi >= 3 || provati.has(p.id)) && !stesso(a, p)).map(p => somiglianza(c, a, p)).filter(x => x.comuni.length > 1).sort((x, y) => y.v + .35 * y.aria - x.v - .35 * x.aria)
  for (const x of tutti) { if (visti.has(x.p.gruppo)) continue; visti.add(x.p.gruppo); r.push(x); if (r.length === quanti) break }
  return r
}
/** Versioni dello stesso profumo (Flowerbomb, Flowerbomb Nectar): dirle simili non insegna niente. */
const stesso = (a: Profumo, b: Profumo) => { const x = a.nome.toLowerCase(), y = b.nome.toLowerCase(); return a.gruppo === b.gruppo || a.marca === b.marca && (x.includes(y) || y.includes(x)) }
/** Tra i profumi gia' sentiti, quello con cui ha piu' in comune: serve per il confronto. */
export function piuVicino(c: Catalogo, a: Profumo, provati: Profumo[]): Vicino | null {
  return provati.filter(p => !stesso(a, p)).map(p => somiglianza(c, a, p)).filter(x => x.comuni.length > 1).sort((x, y) => y.v - x.v)[0] ?? null
}
/** L'opposto si cerca prima tra i profumi gia' sentiti, cosi' il confronto dice qualcosa. */
export function opposto(c: Catalogo, a: Profumo, provati: Profumo[]): Vicino | null {
  const x = provati.filter(p => p.gruppo !== a.gruppo && p.fam !== a.fam).map(p => somiglianza(c, a, p)).sort((p, q) => p.v + p.aria - q.v - q.aria)[0]
  return x && x.v < .12 ? x : null
}
/** Gli ingredienti che stanno piu' spesso con una nota, in volte su 100. */
export function insieme(c: Catalogo, n: number, quanti: number) {
  const k = new Map<number, number>()
  for (const i of c.con[n]) for (const m of c.profumi[i].tutte) if (m !== n) k.set(m, (k.get(m) ?? 0) + 1)
  return [...k].sort((a, b) => b[1] - a[1]).slice(0, quanti).map(([nota, v]) => ({ nota, su100: Math.round(100 * v / c.con[n].length) }))
}
/** In che punto del profumo si sente di solito una nota. */
export function doveSiSente(c: Catalogo, n: number): string | null {
  const s = [0, 0, 0]
  for (const i of c.con[n]) for (let k = 0; k < 3; k++) if (c.profumi[i].note[k].includes(n)) s[k]++
  const t = s[0] + s[1] + s[2], m = Math.max(...s); if (t < 5) return null
  const nome = ['appena spruzzato', 'nel cuore', 'sul fondo'][s.indexOf(m)]
  return (m / t > .75 ? 'quasi sempre ' : m / t > .5 ? 'di solito ' : 'spesso ') + nome
}
