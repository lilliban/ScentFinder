import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ACCORDI, accordi } from './accordi'
import { CURIOSITA, ricostruita } from './curiosita'
import { costruisci, type Catalogo, type Profumo } from './dati'
import foto from './foto.json'
import { fondi, VUOTO } from './fondi'
import { cambioNelTempo, gustoFamiglie, noteAmate, paroleRicorrenti, profilo, type Prova } from './logica'
import { PAROLE, paroleDellaNota, spiega } from './parole'

const c = costruisci(JSON.parse(readFileSync(new URL('../public/dati/profumi.json', import.meta.url), 'utf8')))
/** Un profumo finto con queste note: [testa, cuore, fondo]. */
function finto(strati: string[][]): Profumo {
  const note = [...strati, []].map(s => s.map(n => { const i = c.note.findIndex(x => x.nome === n); if (i < 0) throw Error('manca ' + n); return i }))
  return { ...c.profumi[0], id: 'finto' + strati, note, tutte: note.flat() }
}
const nomi = (s: string[][]) => accordi(c, finto(s)).map(a => a.id)
const voto = (piace: number, parole?: string[]) => ({ piace, quando: 1, ...(parole && { parole }) })
const con = (p: Profumo, voti: Prova['voti'], x: Partial<Prova> = {}): Prova => ({ id: 'x' + p.id, profumo: p.id, inizio: 1, dove: 'pelle', motivo: 'scoperta', voti, ...x })

describe('accordi', () => {
  it('riconosce le strutture classiche', () => {
    expect(nomi([['bergamotto'], ['rosa', 'gelsomino'], ['muschio di quercia', 'patchouli', 'labdano']])).toContain('chypre')
    expect(nomi([['lavanda', 'bergamotto'], ['geranio'], ['fava tonka', 'muschio di quercia', 'vetiver']])).toContain('fougere')
    expect(nomi([['bergamotto'], ['iris'], ['vaniglia', 'benzoino', 'labdano']])).toContain('ambrato')
    expect(nomi([['limone', 'bergamotto', 'arancia'], ['neroli', 'rosmarino'], ['muschio']])).toContain('colonia')
    expect(nomi([['mandarino'], ['gelsomino', 'tuberosa', 'ylang-ylang'], ['sandalo']])).toContain('bianco')
  })
  it('non vede un accordo dove non c\'e\'', () => {
    expect(nomi([['bergamotto'], ['rosa'], ['muschio']])).toEqual([])
    expect(nomi([['pera'], ['gelsomino'], ['vaniglia', 'caramello', 'cacao', 'benzoino']])).toEqual(['gourmand'])
  })
})
describe('conoscenza coerente', () => {
  const chiavi = new Set(Object.keys(foto.foto))
  it('ogni foto citata esiste', () => {
    for (const k of [...Object.keys(CURIOSITA), ...PAROLE.map(p => p.foto), ...ACCORDI.flatMap(a => a.foto)]) expect(chiavi.has(k), k).toBe(true)
  })
  it('le sfumature di ogni nota fanno 1, e la prima famiglia e\' quella che pesa di piu\'', () => {
    for (const n of c.note) if (n.fam >= 0) { expect(n.sfumature.reduce((t, [, w]) => t + w, 0), n.nome).toBeCloseTo(1, 1); expect(n.sfumature.find(([f]) => f === n.fam)![1], n.nome).toBe(Math.max(...n.sfumature.map(x => x[1]))) }
  })
  it('la vaniglia e\' sia ambrata sia gourmand', () => {
    const v = c.note.find(n => n.nome === 'vaniglia')!; expect(v.sfumature.map(([f]) => c.famiglie[f]).sort()).toEqual(['ambrata', 'gourmand'])
  })
  it('ogni parola porta a delle note, e le note comuni hanno una parola', () => {
    for (const p of PAROLE) expect(c.note.some((_, n) => paroleDellaNota(c, n).includes(p.nome.toLowerCase())), p.id).toBe(true)
    for (const n of ['vaniglia', 'gelsomino', 'sandalo', 'bergamotto', 'muschio', 'patchouli']) expect(paroleDellaNota(c, c.note.findIndex(x => x.nome === n)).length, n).toBeGreaterThan(0)
  })
  it('dice quali note sono ricostruite', () => { expect(ricostruita('fresia')).toBeTruthy(); expect(ricostruita('pesca')).toBeTruthy(); expect(ricostruita('rosa')).toBeNull(); expect(ricostruita(undefined)).toBeNull() })
  it('il profilo di un profumo fa 1', () => { for (const p of c.profumi.slice(0, 200)) expect(profilo(c, p).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5) })
})
describe('il voto parla delle note che si sentono in quel momento', () => {
  const p = c.profumi.find(p => p.note[0].length > 1 && p.note[1].length > 1 && p.note[2].length > 1 && new Set(p.tutte).size === p.note.slice(0, 3).flat().length && !p.note[3].length)!
  // Una nota conta solo se ritorna in due profumi: si prova con il profumo e un suo gemello.
  const gemello = (q: Profumo): Catalogo => ({ ...c, per: new Map([...c.per, ['gemello', { ...q, id: 'gemello' }]]) }), due = (pr: Prova): Prova[] => [pr, { ...pr, id: pr.id + '2', profumo: 'gemello' }]
  const C = gemello(p), media = (pr: Prova, s: number) => { const x = new Map(noteAmate(C, due(pr), n => n).map(n => [n.nome, n.v])); const v = p.note[s].map(n => x.get(C.note[n].nome) ?? 0); return v.reduce((a, b) => a + b, 0) / v.length }
  it('se piace all\'inizio e poi no, il merito va alla testa e la colpa al fondo', () => {
    const pr = con(p, { subito: voto(5), due: voto(3), sei: voto(1) })
    expect(media(pr, 0)).toBeGreaterThan(.1); expect(media(pr, 2)).toBeLessThan(-.1); expect(media(pr, 1)).toBeLessThan(media(pr, 0)); expect(media(pr, 1)).toBeGreaterThan(media(pr, 2))
  })
  it('un giudizio a memoria vale per tutto il profumo allo stesso modo', () => {
    const pr = con(p, { sei: voto(5) }, { motivo: 'mio' }); expect(media(pr, 0)).toBeGreaterThan(.05); const x = noteAmate(C, due(pr), n => n); expect(x.length).toBe(new Set(p.tutte).size); expect(x.every(n => n.piace === 2)).toBe(true)
  })
  it('le parole spostano il merito sulle note giuste', () => {
    const q = c.profumi.find(p => spiega(c, p, 'cipria').length === 1 && p.tutte.length > 5)!, n = spiega(c, q, 'cipria')[0]
    const v = (x?: string[]) => noteAmate(gemello(q), due(con(q, { subito: voto(5, x) })), n => n).find(y => y.nome === c.note[n].nome)?.v ?? 0
    expect(v(['cipria'])).toBeGreaterThan(v())
  })
  it('il gusto per le famiglie sale e scende con i voti', () => {
    const f = p.tutte.map(n => c.note[n].fam).find(f => f >= 0)!
    expect(gustoFamiglie(c, [con(p, { subito: voto(5) })])[f]).toBeGreaterThan(0); expect(gustoFamiglie(c, [con(p, { subito: voto(1) })])[f]).toBeLessThan(0)
  })
  it('le parole che tornano, e il cambio nel tempo', () => {
    const [a, b, d] = c.profumi, prove = [con(a, { subito: voto(5, ['caldo', 'verde']), sei: voto(3) }), con(b, { subito: voto(4, ['caldo']), sei: voto(3) }), con(d, { subito: voto(2, ['zuccherino', 'verde']), sei: voto(1) })]
    expect(paroleRicorrenti(prove, 1)).toEqual(['caldo']); expect(paroleRicorrenti(prove, -1)).toEqual([])
    expect(cambioNelTempo(prove)).toBeCloseTo(-4 / 3); expect(cambioNelTempo(prove.slice(0, 2))).toBeNull()
  })
  it('le parole viaggiano tra i dispositivi', () => {
    const a = { ...VUOTO, prove: [con(p, { subito: voto(4, ['caldo']) }, { agg: 2, parole: ['verde'] })] }, b = { ...VUOTO, prove: [con(p, { sei: voto(3) }, { agg: 1 })] }
    const x = fondi(a, b).prove[0]; expect(x.voti.subito?.parole).toEqual(['caldo']); expect(x.parole).toEqual(['verde']); expect(x.voti.sei?.piace).toBe(3)
  })
})
