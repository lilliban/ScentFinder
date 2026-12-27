import type { Profumo } from './dati'

export type Negozio = 'commerciale' | 'nicchia' | 'arabi' | 'tutte'
export const NEGOZI: [Negozio, string, string][] = [
  ['commerciale', 'Sephora, Douglas o simili', 'Le marche più conosciute'],
  ['nicchia', 'Profumeria di nicchia', 'Montale, Xerjoff, Creed, Byredo'],
  ['arabi', 'Negozio di profumi arabi', 'Lattafa, Armaf, Afnan'],
  ['tutte', 'Un po’ di tutto', 'Una profumeria grande o mista'],
]
const piatto = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
const insieme = (s: string) => new Set(s.split(',').map(piatto))
// Compilato a mano: dice dove una marca si trova di solito in Italia, non cosa c'e' oggi sullo scaffale.
const COMMERCIALI = insieme('Acqua di Parma,Armani,Giorgio Armani,Emporio Armani,Azzaro,Balmain,Biagiotti,Laura Biagiotti,Bottega Veneta,Boucheron,Burberry,Bvlgari,Cacharel,Calvin Klein,Carolina Herrera,Cartier,Chanel,Chloé,Chopard,Clarins,Clean,Clinique,Coach,Davidoff,Diesel,Dior,DKNY,Dolce&Gabbana,Donna Karan,Dsquared2,Dsquared 2,Elie Saab,Elizabeth Arden,Emanuel Ungaro,Escada,Estée Lauder,Etro,Furla,Gianfranco Ferre,Givenchy,Gucci,Guerlain,Guess,Guy Laroche,Hermès,Hugo Boss,Iceberg,Issey Miyake,Jean Paul Gaultier,Jimmy Choo,Jo Malone,Joop,Juicy Couture,Juliette Has a Gun,Kate Spade,Kayali,Kenzo,Kilian,Lacoste,Lalique,Lancôme,LANCOME - IDOLE,Lanvin,Loewe,Lolita Lempicka,Maison Margiela,Marc Jacobs,Michael Kors,Missoni,Miu Miu,Montblanc,Moschino,Mugler,MUGLER - ALIEN,Thierry Mugler,Narciso Rodriguez,Nina Ricci,Paco Rabanne,Rabanne,Philipp Plein,Prada,Ralph Lauren,Rituals,Roberto Cavalli,Rochas,Salvatore Ferragamo,Shiseido,Sisley,Stella McCartney,Tiffany,Tom Ford,Tommy Hilfiger,Tous,Trussardi,Valentino,Van Cleef & Arpels,Versace,Viktor&Rolf,Yves Saint Laurent,Zadig & Voltaire,Aquolina,Billie Eilish,Ariana Grande')
const NICCHIA = insieme('Acqua di Parma,Amouage,Anatole Lebreton,Annick Goutal,Goutal,Atelier Cologne,BDK Parfums,Boadicea the Victorious,Bois 1920,Bond No. 9,Born to Stand Out,Botanicae,Byredo,Caron,Carner Barcelona,Casamorati,Clive Christian,Comptoir Sud Pacifique,Creed,Diptyque,Eight & Bob,Essential Parfums,Etat Libre d’Orange,Ex Nihilo,Extrait Ordinario,Frédéric Malle,Fugazzi,Goldfield & Banks,Gritti,Histoires de Parfums,ISTITUTO DELL\'ODORE,Jeroboam,Jo Malone,Jovoy Paris,Juliette Has a Gun,Kilian,L\'Artisan Parfumeur,L.T. Piver,L\'Objet,Laboratorio Olfattivo,Laurent Mazzone,Le Labo,Liquides Imaginaires,Lubin,Maison Francis Kurkdjian,Maison Margiela,Maison Mataha,Mancera,Memo Paris,Meo Fusciuni,Miller Harris,MIND GAMES,Mizensir,Molinard,Montale,Moresque,Nasomatto,Nishane,Orto Parisi,Pantheon Roma,Parfums de Marly,Penhaligon\'s,Pigmentarium,Profumi di Polignano,Profumo di Firenze,Profumum Roma,Robert Piguet,Roja,Roja Dove,Serge Lutens,The Gate Fragrances Paris,The House of Oud,Tiziana Terenzi,Tom Ford,Une Nuit Nomade,Xerjoff,Acqua dell’Elba,Arte Olfatto,Alexandre.J,Costume National,d\'Annam,ānti')
const ARABI = insieme('Lattafa,Lattafa Pride,Armaf,Afnan,Rasasi,Al Haramain,Ajmal,Khadlaj,Maison Alhambra,Al Ambra,Ard Al Zaafaran,Al Zaafaran,Arabiyat Prestige,Arabiyat,Paris Corner,Fragrance World,French Avenue,Swiss Arabian,Rayhaan,Zimaya,Nusuk,Emper,Al Wataniah,Al Rehab,Ahmed Al Maghribi,Riiffs,Gulf Orchid,Arabian Oud,Maison Asrar,Hamidi,Emirates Pride,Alezz Oud,Bharara,Bujairami,Milestone Perfumes,Le Chameau,Risala,Reef,Anfar')
export function siTrova(n: Negozio | null, marca: string) {
  const m = piatto(marca)
  if (n === 'commerciale') return COMMERCIALI.has(m)
  if (n === 'nicchia') return NICCHIA.has(m)
  if (n === 'arabi') return ARABI.has(m)
  return COMMERCIALI.has(m) || NICCHIA.has(m) || ARABI.has(m)
}
export const inNegozio = (n: Negozio | null) => (p: Profumo) => siTrova(n, p.marca)
