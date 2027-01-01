import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { cerca, costruisci, estrai, incorpora, type Altri } from './dati'
import { inNegozio, siTrova } from './negozi'
import { ALTO, BASE, PIENO_A, PIENO_L, posa } from './pezzi/vetrina'
import { calendario } from './pezzi/Promemoria'
import { dolcezza, limiti, noteMalDiTesta, daRiascoltare, noteAmate, esito, famiglie, freno, giudizio, insieme, opposto, prossimo, rivelata, rivelazione, piuVicino, simili, tappaAperta, type Prova } from './logica'

const c = costruisci(JSON.parse(readFileSync(new URL('../public/dati/profumi.json', import.meta.url), 'utf8')))
const ORA = 3_600_000, T0 = new Date(2026, 11, 24, 16, 0).getTime()
const seme = (s: number) => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296 }
const agr = c.famiglie.indexOf('agrumata')
const prova = (id: string, piace: number, i = 0): Prova => ({ id: 'x' + i, profumo: id, inizio: T0 + i * 24 * ORA, dove: 'pelle', motivo: 'scoperta', voti: { subito: { piace, quando: T0 } } })
const diFam = (f: number, si = true) => c.profumi.filter(p => p.negozi >= 3 && (p.fam === f) === si)

describe('voti nel tempo', () => {
  const p = prova(c.profumi[0].id, 4)
  it('apre un voto alla volta', () => {
    expect(tappaAperta({ ...p, voti: {} }, T0)).toBe('subito')
    expect(tappaAperta(p, T0 + ORA)).toBeNull()
    expect(tappaAperta(p, T0 + 2 * ORA)).toBe('due')
    expect(tappaAperta(p, T0 + 6 * ORA)).toBe('sei')
  })
  it('rivela solo il giorno dopo alle 9, e da li\' non si vota piu\'', () => {
    expect(new Date(rivelazione(p)).getDate()).toBe(25)
    expect(rivelata(p, rivelazione(p) - 1)).toBe(false)
    expect(rivelata(p, rivelazione(p))).toBe(true)
    expect(tappaAperta(p, rivelazione(p))).toBeNull()
    expect(rivelata({ ...p, voti: {} }, rivelazione(p))).toBe(false)
  })
  it('pesa di piu\' il voto dopo 6 ore', () => {
    const q: Prova = { ...p, voti: { subito: { piace: 1, quando: 0 }, sei: { piace: 5, quando: 0 } } }
    expect(giudizio(q)!).toBeGreaterThan(0); expect(esito(q)).toBe('piace')
  })
})

describe('consiglio', () => {
  it('non ripete mai lo stesso profumo, neanche in un\'altra concentrazione', () => {
    const r = seme(1), prove: Prova[] = []; const g = new Set<string>()
    for (let i = 0; i < 60; i++) { const x = prossimo(c, prove, [], r)!; expect(g.has(x.profumo.gruppo)).toBe(false); g.add(x.profumo.gruppo); prove.push(prova(x.profumo.id, (1 + Math.floor(r() * 5)) as 1, i)) }
  })
  it('salta quelli che in negozio non c\'erano', () => {
    const a = prossimo(c, [], [], seme(3))!.profumo
    expect(prossimo(c, [], [a.id], seme(3))!.profumo.gruppo).not.toBe(a.gruppo)
  })
  it('riprova una famiglia bocciata dopo 2-3 profumi, non prima', () => {
    const [b] = diFam(agr), altri = diFam(agr, false).slice(0, 3).map((p, i) => prova(p.id, 4, i + 1)), prove = [prova(b.id, 1)]
    for (let s = 0; s < 40; s++) {
      expect(prossimo(c, prove, [], seme(s))!.profumo.fam).not.toBe(agr)
      expect(prossimo(c, [...prove, altri[0]], [], seme(s))!.profumo.fam).not.toBe(agr)
      const x = prossimo(c, [...prove, ...altri], [], seme(s))!; expect(x.profumo.fam).toBe(agr); expect(x.motivo).toBe('riprova')
    }
  })
  it('dopo 3 bocciature la propone sempre meno, dopo 20 mai', () => {
    const a = diFam(agr), b = (n: number) => famiglie(c, a.slice(0, n).map((p, i) => prova(p.id, 1, i)))[agr]
    expect(b(2).stato).toBe('normale'); expect(b(3).stato).toBe('meno'); expect(freno(b(3))).toBeLessThan(1)
    expect(freno(b(8))).toBeLessThan(freno(b(3))); expect(freno(b(8))).toBeGreaterThan(0)
    expect(b(20).stato).toBe('esclusa')
    const prove = a.slice(0, 20).map((p, i) => prova(p.id, 1, i))
    for (let s = 0; s < 60; s++) expect(prossimo(c, prove, [], seme(s))!.profumo.fam).not.toBe(agr)
  })
  it('impara: chi ama una famiglia la riceve piu\' spesso del caso', () => {
    const f = c.famiglie.indexOf('gourmand'), r = seme(9), prove: Prova[] = []; let n = 0
    for (let i = 0; i < 45; i++) { const x = prossimo(c, prove, [], r)!.profumo; prove.push(prova(x.id, x.fam === f ? 5 : 2, i)); if (i >= 15 && x.fam === f) n++ }
    const caso = c.profumi.filter(p => p.negozi >= 5 && p.fam === f).length / c.profumi.filter(p => p.negozi >= 5).length
    expect(n / 30).toBeGreaterThan(caso * 1.8)
  })
})

describe('collegamenti', () => {
  const coco = c.profumi.find(p => p.nome === 'Coco Mademoiselle' && p.conc === 'eau-de-parfum')!
  it('i simili hanno note in comune e non sono lo stesso profumo', () => {
    const s = simili(c, coco, 4, new Set()); expect(s).toHaveLength(4)
    for (const x of s) { expect(x.comuni.length).toBeGreaterThan(1); expect(x.p.gruppo).not.toBe(coco.gruppo) }
  })
  it('per il confronto sceglie un profumo gia\' provato', () => {
    const f = c.profumi.find(p => p.nome === 'Flowerbomb' && p.conc === 'eau-de-parfum')!
    expect(piuVicino(c, coco, [coco, f])!.p.id).toBe(f.id); expect(piuVicino(c, coco, [coco])).toBeNull()
  })
  it('l\'opposto viene dai profumi provati', () => {
    const brit = c.profumi.find(p => p.nome === 'Brit' && p.marca === 'Burberry')!
    expect(opposto(c, coco, [coco, brit])!.p.id).toBe(brit.id); expect(opposto(c, coco, [])).toBeNull()
  })
  it('conta gli ingredienti che stanno insieme', () => {
    const g = c.note.findIndex(n => n.nome === 'gelsomino'), x = insieme(c, g, 4); expect(x).toHaveLength(4); expect(x[0].su100).toBeGreaterThan(20)
  })
})

describe('profumi che hai gia\'', () => {
  const altri: Altri = JSON.parse(readFileSync(new URL('../public/dati/altri.json', import.meta.url), 'utf8'))
  const mio = (id: string, piace: 1 | 2 | 3 | 4 | 5, i = 0): Prova => ({ id: 'm' + i, profumo: id, inizio: T0, dove: 'pelle', motivo: 'mio', mio: true, voti: { sei: { piace, quando: T0 } } })
  it('si vedono subito, contano nel gusto e non vengono riproposti', () => {
    const p = c.profumi.find(p => p.negozi >= 5)!, m = mio(p.id, 5), r = seme(4)
    expect(rivelata(m, T0)).toBe(true); expect(tappaAperta(m, T0)).toBeNull(); expect(famiglie(c, [m])[p.fam].piaciuti).toBe(1)
    for (let i = 0; i < 300; i++) expect(prossimo(c, [m], [], r)!.profumo.gruppo).not.toBe(p.gruppo)
  })
  it('trova i nomi senza accenti ne\' apostrofi', () => {
    expect(cerca(c.profumi, 'jadore dior', 5)[0].gruppo).toBe('dior/jadore'); expect(cerca(c.profumi, '  ', 5)).toEqual([])
  })
  it('aggiunge un profumo fuori dal catalogo femminile senza toccare gli altri', () => {
    const r = altri.profumi.find(x => x[9] >= 5 && x[7][0].length)!, n = incorpora(c, [estrai(altri, r)]), p = n.per.get(r[0])!
    expect(c.per.has(r[0])).toBe(false); expect(n.profumi).toHaveLength(c.profumi.length + 1)
    expect(p.tutte.map(i => n.note[i].nome)).toEqual([...new Set(r[7].flat())].map(i => altri.note[i][0]))
    for (const i of p.tutte) expect(n.con[i]).toContain(n.profumi.length - 1)
  })
})

describe('ricordi e note amate', () => {
  const [a, b] = c.profumi.filter(p => p.negozi >= 5), nuovo = (x: Partial<Prova>): Prova => ({ ...prova(a.id, 4), ...x })
  const ric = nuovo({ id: 'r', motivo: 'ricordo', voti: { sei: { piace: 5, quando: 1 } } })
  it('un ricordo non si svela, non si vota e non giudica la famiglia', () => {
    expect(rivelata(ric, Date.now() * 2)).toBe(false); expect(tappaAperta(ric, T0)).toBeNull(); expect(famiglie(c, [ric])[a.fam].prove).toBe(0)
  })
  it('viene riproposto dopo due prove, poi non piu\'', () => {
    const altre = diFam(a.fam, false).filter(p => p.gruppo !== a.gruppo).slice(0, 3).map((p, i) => prova(p.id, 4, i + 1))
    expect(prossimo(c, [ric], [], seme(2))!.motivo).not.toBe('riascolto')
    const x = prossimo(c, [ric, ...altre.slice(0, 2)], [], seme(2))!; expect([x.profumo.id, x.motivo]).toEqual([a.id, 'riascolto'])
    const fatta = nuovo({ id: 'v', motivo: 'riascolto', inizio: T0 + 9e8 })
    expect(daRiascoltare(c, [ric, ...altre, fatta])).toEqual([]); expect(prossimo(c, [ric, ...altre, fatta], [], seme(2))!.motivo).not.toBe('riascolto')
  })
  it('una nota toccata pesa piu\' delle altre', () => {
    const nome = c.note[a.tutte[a.tutte.length - 1]].nome, x = noteAmate(c, [nuovo({ amate: [nome] })], n => n)
    expect(x.map(n => n.nome)).toEqual([nome]); expect(x[0].v).toBeGreaterThan(0)
  })
  it('senza ripetizioni non si sbilancia, e le bocciate scendono', () => {
    expect(noteAmate(c, [prova(a.id, 5)], n => n)).toEqual([])
    const comune = c.profumi.find(p => p.id !== a.id && p.tutte.some(n => a.tutte.includes(n)))!
    expect(noteAmate(c, [prova(a.id, 1), prova(comune.id, 1, 1)], n => n).every(n => n.v < 0)).toBe(true); expect(b.id).not.toBe(a.id)
  })
})

describe('negozi e promemoria', () => {
  it('propone solo marche del tipo di negozio scelto', () => {
    const r = seme(5)
    for (const n of ['commerciale', 'nicchia', 'arabi'] as const) { const prove: Prova[] = []; for (let i = 0; i < 25; i++) { const x = prossimo(c, prove, [], r, inNegozio(n))!; expect(siTrova(n, x.profumo.marca), `${n} ${x.profumo.marca}`).toBe(true); prove.push(prova(x.profumo.id, 3, i)) } }
    expect(siTrova('commerciale', 'Montale')).toBe(false); expect(siTrova('nicchia', 'Montale')).toBe(true); expect(siTrova('commerciale', 'Lancôme')).toBe(true)
  })
  it('il calendario ha solo gli avvisi ancora utili', () => {
    const p = prova(c.profumi[0].id, 4), x = calendario(p, { nome: 'Sì, Passione', marca: 'Armani' }, T0 + ORA, 'https://x')!
    expect(x.match(/BEGIN:VEVENT/g)).toHaveLength(2); expect(x).toContain('SUMMARY:Risenti Sì\\, Passione e votalo'); expect(x).toContain('DTSTART:' + new Date(T0 + 2 * ORA).toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z')
    expect(calendario(p, { nome: 'a', marca: 'b' }, T0 + 3 * ORA, '')!.match(/BEGIN:VEVENT/g)).toHaveLength(1); expect(calendario(p, { nome: 'a', marca: 'b' }, T0 + 7 * ORA, '')).toBeNull()
  })
})

describe('sensazioni', () => {
  const dolce = c.profumi.find(p => p.nome === 'Goddess Amber Vanilla')!
  const gradite = c.profumi.filter(p => p.negozi >= 5 && p.id !== dolce.id && p.tutte.some(n => c.note[n].nome === 'vaniglia')).sort((a, b) => dolcezza(c, b) - dolcezza(c, a)).slice(0, 12).map((p, i) => prova(p.id, 5, i))
  const media = (tag: string[]) => { const r = seme(8), x: number[] = []; for (let i = 0; i < 80; i++) { const y = prossimo(c, [...gradite, { ...prova(dolce.id, 3.5, 20), impressioni: tag }], [], r)!; if (y.motivo === 'affine') x.push(dolcezza(c, y.profumo)) } return x.reduce((a, b) => a + b, 0) / x.length }
  it('dopo "troppo dolce" i consigli sono piu\' bilanciati, ma la vaniglia resta', () => {
    expect(dolcezza(c, dolce)).toBeGreaterThan(.5); expect(limiti(c, []).max).toBe(1); expect(media(['dolce'])).toBeLessThan(media([]) - .03)
    expect(noteAmate(c, [...gradite, { ...prova(dolce.id, 3.5, 20), impressioni: ['dolce'] }], n => n).find(n => n.nome === 'vaniglia')!.v).toBeGreaterThan(.12)
  })
  it('per il mal di testa servono due profumi, e chi non lo da\' scagiona le sue note', () => {
    const [a, b] = c.profumi.filter(p => p.tutte.some(n => c.note[n].nome === 'tuberosa')), m = (id: string, k: string, i: number) => ({ ...prova(id, 2, i), impressioni: [k] }), t = c.note.findIndex(n => n.nome === 'tuberosa')
    expect(noteMalDiTesta(c, [m(a.id, 'testa', 0)])).toEqual([]); expect(noteMalDiTesta(c, [m(a.id, 'testa', 0), m(b.id, 'testa', 1)])).toContain(t)
    expect(noteMalDiTesta(c, [m(a.id, 'testa', 0), m(b.id, 'testa', 1), m(a.id, 'notesta', 2)])).not.toContain(t)
  })
})

describe('vetrina', () => {
  it('ogni boccetta riempie lo stesso spazio e poggia sulla stessa linea', () => {
    for (const m of [[400, 300, 600, 700, 1000, 255, 0], [100, 50, 900, 950, 1000, 240, 0], [300, 100, 500, 950, 700, 255, 1], [50, 400, 950, 700, 1600, 255, 0]] as const) {
      const p = posa([...m]), n = (k: 'width' | 'left' | 'top') => parseFloat(p[k] as string) / 100, [x0, y0, x1, y1, a] = m.map(v => v / 1000), alta = n('width') / a / ALTO
      const l = n('width') * (x1 - x0), h = alta * (y1 - y0)
      expect(l).toBeLessThanOrEqual(PIENO_L + 1e-6); expect(h).toBeLessThanOrEqual(PIENO_A + 1e-6); expect(Math.max(l / PIENO_L, h / PIENO_A)).toBeCloseTo(1, 5)
      expect(n('top') + alta * y1).toBeCloseTo(BASE, 5); expect(n('left') + n('width') * (x0 + x1) / 2).toBeCloseTo(.5, 5)
    }
  })
})
