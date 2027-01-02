import type { Catalogo, Profumo } from './dati'

/** Gli accordi: combinazioni di note che insieme fanno un odore riconoscibile, piu' delle note prese una a una.
 *  Regole nostre. Riferimento: Giorgia Martone, La grammatica dei profumi, Gribaudo 2019. */
export interface Accordo { id: string; nome: string; che: string; testo: string; /** dall'alto al fondo */ foto: string[] }
export const ACCORDI: Accordo[] = [
  { id: 'chypre', foto: ['bergamotto', 'rosa', 'muschio-di-quercia'], nome: 'Chypre', che: 'uno chypre', testo: 'Parte luminoso di agrumi e scende nell’ombra del sottobosco: muschio di quercia, patchouli, labdano. Il nome viene da un profumo di François Coty del 1917.' },
  { id: 'fougere', foto: ['lavanda', 'geranio', 'fava-tonka'], nome: 'Fougère', che: 'un fougère', testo: 'Significa «felce», ma è un’invenzione: lavanda, fava tonka e note di bosco. È nato a fine Ottocento e ha segnato la profumeria maschile.' },
  { id: 'colonia', foto: ['limone', 'fiori-d-arancio', 'erbe'], nome: 'Acqua di colonia', che: 'una colonia', testo: 'Tanti agrumi con neroli, petitgrain o erbe aromatiche. Fresca e breve: dura poco per natura.' },
  { id: 'bianco', foto: ['gelsomino', 'tuberosa', 'ylang-ylang'], nome: 'Fiori bianchi', che: 'un bouquet di fiori bianchi', testo: 'Gelsomino, tuberosa, fiori d’arancio, ylang-ylang. Sembrano innocenti, ma insieme sono intensi, solari, quasi carnali.' },
  { id: 'cipriato', foto: ['iris', 'violetta', 'eliotropio'], nome: 'Cipriato', che: 'un cipriato', testo: 'Ricorda la cipria: iris, violetta, eliotropio. Morbido, asciutto, un po’ d’altri tempi.' },
  { id: 'gourmand', foto: ['cacao', 'caramello', 'vaniglia'], nome: 'Gourmand', che: 'un gourmand', testo: 'Sa di cose da mangiare: caramello, cacao, pralina, miele. È una famiglia giovane, lanciata da Angel nel 1992.' },
  { id: 'ambrato', foto: ['vaniglia', 'labdano', 'ambra'], nome: 'Ambrato', che: 'un ambrato', testo: 'Vaniglia e resine calde: labdano, benzoino, balsami. Avvolge e resta a lungo sulla pelle. Shalimar, del 1925, ne è il simbolo.' },
]
const S = (s: string) => new Set(s.split(','))
const QUERCIA = S('muschio di quercia,muschio vegetale,evernyl'), BIANCHI = S('gelsomino,gelsomino sambac,tuberosa,fiori d\'arancio,neroli,gardenia,ylang-ylang,frangipane,tiaré'), CIPRIA = S('iris,radice di iris,violetta,eliotropio,note cipriate,mimosa,aldeidi'),
  RESINE = S('labdano,benzoino,opoponax,storace,balsamo del Perù,balsamo del Tolù,mirra,accordo ambrato'), VANIGLIA = S('vaniglia,vaniglia del Madagascar,bacca di vaniglia'), DOLCI = S('caramello,pralina,cacao,cioccolato,caffè,miele,zucchero,zucchero filato,zucchero di canna,marshmallow,caramella mou,sciroppo d\'acero,nocciola,pistacchio,latte,panna,mandorla,cocco'),
  ERBE = S('neroli,petitgrain,rosmarino,lavanda,verbena,basilico'), CUMARINA = S('fava tonka,cumarina,fieno')
export function accordi(c: Catalogo, p: Profumo): Accordo[] {
  const nomi = p.tutte.map(n => c.note[n].nome), q = (x: Set<string>) => nomi.filter(n => x.has(n)).length, ha = (...x: string[]) => x.some(n => nomi.includes(n))
  const agrumi = p.tutte.filter(n => c.famiglie[c.note[n].fam] === 'agrumata').length, dolci = q(DOLCI)
  const si: Record<string, boolean> = {
    chypre: agrumi > 0 && dolci < 2 && (q(QUERCIA) > 0 && ha('patchouli', 'labdano') || ha('patchouli') && ha('labdano') && ha('rosa', 'gelsomino')),
    fougere: ha('lavanda', 'lavandino') && q(CUMARINA) > 0 && (q(QUERCIA) > 0 || ha('geranio', 'vetiver')),
    colonia: agrumi > 2 && q(ERBE) > 0 && dolci === 0 && q(VANIGLIA) === 0,
    bianco: q(BIANCHI) > 2, cipriato: q(CIPRIA) > 1, gourmand: dolci > 1, ambrato: q(VANIGLIA) > 0 && q(RESINE) > 0 && dolci < 2,
  }
  return ACCORDI.filter(a => si[a.id]).slice(0, 2)
}
