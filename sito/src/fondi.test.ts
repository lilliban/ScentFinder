import { describe, expect, it } from 'vitest'
import { VUOTO, daSalvare, fondi, idMio, stessoStato, type Stato } from './fondi'
import type { Prova } from './logica'

const p = (id: string, x: Partial<Prova> = {}): Prova => ({ id, profumo: 'P' + id, inizio: 100, dove: 'pelle', motivo: 'scoperta', voti: {}, agg: 100, ...x })
const s = (x: Partial<Stato>): Stato => ({ ...VUOTO, ...x })
const unisce = (a: Stato, b: Stato) => { const r = daSalvare(fondi(a, b)); expect(daSalvare(fondi(b, a))).toEqual(r); expect(daSalvare(fondi(r, b))).toEqual(r); return r }

describe('due dispositivi', () => {
  it('somma prove diverse', () => { expect(unisce(s({ prove: [p('1')] }), s({ prove: [p('2')] })).prove.map(x => x.id)).toEqual(['1', '2']) })
  it('tiene tutti i voti della stessa prova', () => {
    const r = unisce(s({ prove: [p('1', { voti: { subito: { piace: 3, quando: 100 } }, agg: 101 })] }), s({ prove: [p('1', { voti: { due: { piace: 5, quando: 200, sento: 'si' } }, agg: 200 })] }))
    expect(r.prove[0].voti.subito!.piace).toBe(3); expect(r.prove[0].voti.due!.piace).toBe(5)
  })
  it('tra due voti per la stessa ora vale l\'ultimo dato', () => {
    const v = (piace: 1 | 5, quando: number) => s({ prove: [p('1', { voti: { sei: { piace, quando } }, agg: quando })] })
    expect(unisce(v(1, 300), v(5, 200)).prove[0].voti.sei!.piace).toBe(1)
  })
  it('un profumo tolto non ritorna, ma si puo\' rimettere', () => {
    const id = idMio('X'), m = p(id, { profumo: 'X', motivo: 'mio', mio: true })
    expect(unisce(s({ tolti: { [id]: 150 } }), s({ prove: [m] })).prove).toEqual([])
    expect(unisce(s({ tolti: { [id]: 150 } }), s({ prove: [{ ...m, agg: 200 }] })).prove).toHaveLength(1)
  })
  it('lo stesso profumo aggiunto da due parti resta uno, anche con i vecchi id', () => {
    const m = (id: string, agg: number) => s({ prove: [p(id, { profumo: 'X', motivo: 'mio', mio: true, agg })] })
    expect(unisce(m('m1', 100), m('m2', 200)).prove.map(x => x.id)).toEqual([idMio('X')])
  })
  it('una foto tolta dopo resta tolta', () => { expect(unisce(s({ foto: { g: { t: 5 } } }), s({ foto: { g: { t: 9, via: true } } })).foto.g.via).toBe(true) })
  it('proposta e proprietario non lasciano il dispositivo', () => {
    const a = s({ proposta: { id: 'P9', motivo: 'scoperta' }, proprietario: 'io' })
    expect(daSalvare(a).proposta).toBeNull(); expect(daSalvare(a).proprietario).toBeNull(); expect(fondi(a, VUOTO).proposta!.id).toBe('P9'); expect(stessoStato(a, VUOTO)).toBe(true)
    expect(fondi(a, s({ prove: [p('9')] })).proposta).toBeNull()
  })
})
