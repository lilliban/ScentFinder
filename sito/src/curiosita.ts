/** Curiosita' sugli ingredienti. La chiave e' quella della foto. */
export const CURIOSITA: Record<string, { nome: string; testo: string }> = {
  iris: { nome: 'Iris', testo: 'In profumeria si usa la radice, non il fiore: va fatta essiccare per anni.' },
  gelsomino: { nome: 'Gelsomino', testo: 'Si raccoglie prima dell’alba o al mattino presto, perché profuma soprattutto di notte.' },
  rosa: { nome: 'Rosa', testo: 'Servono migliaia di chili di petali per un solo chilo di olio essenziale.' },
  vaniglia: { nome: 'Vaniglia', testo: 'È il frutto di un’orchidea. Fuori dal Messico i fiori si impollinano a mano, uno per uno.' },
  tuberosa: { nome: 'Tuberosa', testo: 'Continua a sprigionare profumo anche dopo essere stata colta.' },
  mughetto: { nome: 'Mughetto', testo: 'Non se ne ricava un olio: i profumieri lo ricostruiscono con altre molecole.' },
  'fiori-d-arancio': { nome: 'Fiori d’arancio', testo: 'Dall’arancio amaro nascono tre note: neroli e fiori d’arancio dai fiori, petitgrain da foglie e rametti.' },
  vetiver: { nome: 'Vetiver', testo: 'È un’erba, ma il profumo sta tutto nelle radici.' },
  patchouli: { nome: 'Patchouli', testo: 'Il profumo viene dalle foglie, che si fanno seccare prima di distillarle.' },
  violetta: { nome: 'Violetta', testo: 'Il suo profumo va e viene: le molecole che lo formano stancano in fretta il naso.' },
  osmanto: { nome: 'Osmanto', testo: 'Un fiore minuscolo che ricorda l’albicocca.' },
  'muschio-di-quercia': { nome: 'Muschio di quercia', testo: 'Non è un muschio: è un lichene che cresce sulle querce.' },
  'fava-tonka': { nome: 'Fava tonka', testo: 'È un seme che sa di mandorla, vaniglia e fieno, grazie alla cumarina.' },
  zafferano: { nome: 'Zafferano', testo: 'Sono gli stimmi di un croco, raccolti a mano: ogni fiore ne ha solo tre.' },
  peonia: { nome: 'Peonia', testo: 'Dal fiore non si estrae un olio per i profumi: la nota di peonia è una ricostruzione.' },
  'ylang-ylang': { nome: 'Ylang-ylang', testo: 'I fiori nascono verdi e si colgono quando diventano gialli, il momento in cui profumano di più.' },
  sandalo: { nome: 'Sandalo', testo: 'Il profumo è nel cuore del tronco e cresce con l’età dell’albero.' },
  'ambra-grigia': { nome: 'Ambra grigia', testo: 'Nasce nell’intestino del capodoglio e matura per anni in mare. Oggi si usa quasi sempre una versione di sintesi.' },
  lavanda: { nome: 'Lavanda', testo: 'Il nome viene probabilmente da «lavare»: si usava per profumare l’acqua e i panni.' },
  muschio: { nome: 'Muschio', testo: 'Un tempo veniva da un piccolo cervo. Oggi è di sintesi e ricorda il cotone pulito, come nella foto.' },
}
const GIORNO = ['iris', 'gelsomino', 'peonia', 'fiori-d-arancio', 'vaniglia', 'rosa', 'ylang-ylang', 'mughetto', 'lavanda', 'osmanto', 'violetta', 'tuberosa']
export const delGiorno = (t: number) => { const d = new Date(t); return GIORNO[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000) % GIORNO.length] }
