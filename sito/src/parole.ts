import type { Catalogo, Profumo } from './dati'

/** Le parole per dire cosa si sente. Ogni parola porta alle note che di solito danno quell'impressione. */
export interface Parola { id: string; /** chiave della foto */ foto: string; nome: string; vuolDire: string; famiglie?: string[]; note?: Set<string> }
const S = (s: string) => new Set(s.split(','))
export const PAROLE: Parola[] = [
  { id: 'frizzante', foto: 'limone', nome: 'Frizzante', vuolDire: 'punge e rinfresca, come la scorza di un agrume spremuta', famiglie: ['agrumata'], note: S('pepe rosa,zenzero,aldeidi,champagne') },
  { id: 'verde', foto: 'erbe', nome: 'Verde', vuolDire: 'foglie, steli spezzati, erba tagliata', note: S('galbano,note verdi,foglie di violetta,foglie verdi,foglie di fico,erba,bambù,tè verde,basilico,menta,giacinto,ribes nero,mughetto,foglie di pomodoro,edera,petitgrain') },
  { id: 'fiorito', foto: 'rosa', nome: 'Fiorito', vuolDire: 'un fiore solo o un mazzo intero', famiglie: ['floreale'] },
  { id: 'succoso', foto: 'pesca', nome: 'Succoso', vuolDire: 'frutta matura, dolce e un po’ acida', famiglie: ['fruttata'] },
  { id: 'cipria', foto: 'iris', nome: 'Cipria', vuolDire: 'polveroso e morbido, come un vecchio astuccio di trucco', note: S('iris,radice di iris,violetta,eliotropio,note cipriate,mimosa,muschio bianco,ambretta') },
  { id: 'pulito', foto: 'muschio', nome: 'Pulito', vuolDire: 'bucato, sapone, pelle appena lavata', note: S('muschio,muschio bianco,aldeidi,lavanda,neroli,fresia,mughetto,ambrettolide,cashmere,note ozoniche') },
  { id: 'cremoso', foto: 'cocco', nome: 'Cremoso', vuolDire: 'liscio e rotondo, come latte o burro', note: S('sandalo,latte,latte di cocco,latte di mandorla,cocco,panna,burro,fava tonka,frangipane,tiaré,gardenia,tuberosa,vaniglia,fico,riso') },
  { id: 'zuccherino', foto: 'caramello', nome: 'Zuccherino', vuolDire: 'caramelle, dolci da forno, sciroppo', famiglie: ['gourmand'] },
  { id: 'caldo', foto: 'ambra', nome: 'Caldo', vuolDire: 'resine, ambra, vaniglia: avvolge e resta', famiglie: ['ambrata'], note: S('cannella,sandalo,cumarina') },
  { id: 'speziato', foto: 'cannella', nome: 'Speziato', vuolDire: 'pizzica o scalda, come in cucina', famiglie: ['speziata'] },
  { id: 'legnoso', foto: 'legno-di-cedro', nome: 'Legnoso', vuolDire: 'asciutto: matite temperate, cassetti, tronchi', famiglie: ['legnosa'] },
  { id: 'terroso', foto: 'vetiver', nome: 'Terroso', vuolDire: 'terra umida, radici, sottobosco', note: S('patchouli,foglie di patchouli,vetiver,vetiver di Haiti,muschio di quercia,muschio vegetale,cipriolo,note terrose,barbabietola,semi di carota') },
  { id: 'fumoso', foto: 'incenso', nome: 'Affumicato', vuolDire: 'camino, incenso, legno bruciato', note: S('fumo,incenso,catrame di betulla,betulla,cipriolo,legno di guaiaco,tabacco,foglie di tabacco,papiro,oud,tè nero') },
  { id: 'pelle', foto: 'tabacco', nome: 'Di pelle', vuolDire: 'cuoio, animale, un po’ selvatico', note: S('cuoio,pelle scamosciata,oud,castoreo,zibetto,ambra grigia,labdano,cumino,zafferano') },
  { id: 'mare', foto: 'note-marine', nome: 'Di mare', vuolDire: 'aria salata, acqua, brezza', famiglie: ['fresca e acquatica'] },
]
const per = new Map(PAROLE.map(p => [p.id, p]))
/** Conta anche una sfumatura forte: la vaniglia e' calda e zuccherina insieme. */
const calza = (c: Catalogo, x: Parola, n: number) => !!x.note?.has(c.note[n].nome) || c.note[n].sfumature.some(([f, w]) => (w >= .35 || f === c.note[n].fam) && x.famiglie?.includes(c.famiglie[f]))
/** Le note del profumo che spiegano quella parola. */
export function spiega(c: Catalogo, p: Profumo, id: string): number[] {
  const x = per.get(id); if (!x) return []
  return p.tutte.filter(n => calza(c, x, n))
}
/** Le parole che descrivono bene una nota. */
export const paroleDellaNota = (c: Catalogo, n: number) => PAROLE.filter(x => calza(c, x, n)).map(x => x.nome.toLowerCase())
export const parola = (id: string) => per.get(id)
/** Quanta essenza c'e', di solito, secondo il nome sulla boccetta. */
export const CONCENTRAZIONI: Record<string, { nome: string; quanto: string; durata: string }> = {
  'eau-de-cologne': { nome: 'Eau de cologne', quanto: '3-5%', durata: 'leggera, svanisce in fretta' },
  'eau-de-toilette': { nome: 'Eau de toilette', quanto: '5-12%', durata: 'fresca, dura qualche ora' },
  'eau-de-parfum': { nome: 'Eau de parfum', quanto: '10-15%', durata: 'più piena, accompagna per buona parte della giornata' },
  parfum: { nome: 'Parfum', quanto: '15-40%', durata: 'la più ricca: ne basta pochissimo' },
  extrait: { nome: 'Extrait', quanto: '15-40%', durata: 'la più ricca: ne basta pochissimo' },
}
