import { CREDITI } from '../contesto'
import { useDati } from '../contesto'
export function Fonti() {
  const c = useDati(), x = Object.entries(CREDITI).sort((a, b) => a[0].localeCompare(b[0])), vere = x.filter(([, f]) => !f.ai), ai = x.filter(([, f]) => f.ai)
  const n = (k: string) => k.replaceAll('-', ' ')
  return (
    <div className="pagina fonti">
      <h1 className="t2">Fonti e foto</h1>
      <h2 className="t3">Profumi</h2>
      <p>Catalogo di <a href="https://github.com/vincent-vonberg-cloud/riechtteuer-data">riechtteuer.com</a>, versione {c.versione}, con dati di Scento Team (scento.com), entrambi con licenza <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Le note sono state tradotte, riclassificate e filtrate. Anni e creatori anche da <a href="https://www.wikidata.org">Wikidata</a>.</p>
      <p>Famiglia e «profumi femminili» sono stime ricavate dai dati, non classificazioni delle marche. Le foto delle boccette sono mostrate dai siti dei negozi indicati in ogni scheda: i diritti restano loro e delle marche.</p>
      <h2 className="t3">Famiglie, accordi e parole</h2>
      <p>Le sfumature di ogni ingrediente, gli accordi e i tempi della piramide seguono le idee di Giorgia Martone, La grammatica dei profumi, Gribaudo. Testi, pesi e regole sono nostri, e qualche semplificazione anche.</p>
      <h2 className="t3">Foto</h2>
      <p>Immagini generate con AI: {ai.map(([k]) => n(k)).join(', ')}.</p>
      <p>Da Wikimedia Commons, ridimensionate e in parte scontornate:</p>
      <ul>{vere.map(([k, f]) => <li key={k}><a href={f.pagina}>{n(k)}</a>, {f.autore || 'autore non indicato'}, {f.licenzaUrl ? <a href={f.licenzaUrl}>{f.licenza}</a> : f.licenza}</li>)}</ul>
    </div>
  )
}
