# ScentFinder

Catalogo di profumi con famiglie olfattive e note, base del sistema di raccomandazione.

## Schema
- **Profumo**: id, nome, marca, concentrazione, anno, creatore, articolo Wikipedia. `gruppo` unisce le concentrazioni dello stesso profumo.
- **Nota**: nome italiano, la sua **famiglia** (11 in tutto) e le **sfumature**: la vaniglia e' meta' ambrata e meta' gourmand. Stanno in `data/manuale/sfaccettature.txt`.
- **Accordo**: note che insieme fanno un odore riconoscibile (chypre, fougère, ambrato...). Regole in `sito/src/accordi.ts`.
- **Parola**: come si dice cio' che si sente (cremoso, cipria...), collegata alle note che lo spiegano. In `sito/src/parole.ts`.
- **Profumo - ha nota - Nota**: `note` = [testa, cuore, fondo, senza strato], indici nella tabella `note`.
- **Profumo - profilo - Famiglia**: `profilo` = quota di ogni famiglia; `famiglia` e `seconda` sono le dominanti, **stimate dalle note** e corrette per quanto ogni famiglia e' comune. Non sono la classificazione ufficiale della marca.
- `negozi`: conteggio di pagine di negozi e codici a barre, indizio di quanto e' facile trovarlo.
- `verifica`: grado di conferma delle note nella fonte (`agreement` = piu' fonti concordi, `maker` = la marca, `single-source` = una sola fonte).

## Uso
    python scripts/costruisci_catalogo.py    # da data/raw a data/catalogo.json
    python scripts/verifica_catalogo.py      # controlli, esce con errore se qualcosa non torna
    python scripts/classici_mancanti.py      # quali classici mancano

Correzioni e profumi nuovi vanno in `data/manuale/aggiunte.json`; i nomi italiani delle note in `data/manuale/note_it.txt`.

## Fonti
- [riechtteuer.com](https://github.com/vincent-vonberg-cloud/riechtteuer-data), CC BY 4.0, versione d-20261224-0523. Modificato: filtrato, note tradotte e riclassificate, doppioni uniti. Include dati di Scento Team, scento.com (CC BY 4.0) e codici a barre di Open Beauty Facts (ODbL 1.0), qui usati solo come conteggio.
- [Wikidata](https://www.wikidata.org), CC0: anni e creatori.

## Il sito

React, TypeScript, Vite e Motion, nella cartella `sito/`.

```
cd sito
npm install
npm run dev      # apre il sito in locale
npm test         # regole di voto, consiglio e collegamenti
npm run build    # versione da pubblicare, in sito/dist
```

- `scripts/prepara_sito.py` prende dal catalogo solo i profumi femminili e scrive `sito/public/dati/profumi.json`. Il genere e' una stima da nomi e link dei negozi; si corregge con `"genere"` in `data/manuale/aggiunte.json`.
- Ogni voto parla delle note che si sentono in quel momento: subito la testa, dopo 2 ore il cuore, dopo 6 il fondo.
- Sfumature, accordi e tempi seguono le idee di Giorgia Martone, *La grammatica dei profumi*, Gribaudo. Testi, pesi e regole sono nostri.
- `sito/src/logica.ts` contiene le regole: tappe di voto, note svelate il giorno dopo alle 9, famiglie che piacciono o no, prossimo profumo.
- Al primo accesso si aggiungono i profumi che si hanno gia' (`src/pagine/Miei.tsx`), poi dalla pagina Gusto. La ricerca usa anche `public/dati/altri.json`, cioe' tutto il catalogo; i consigli restano femminili.
- Voti e foto stanno nel browser (IndexedDB). Se in `src/firebase.ts` c'e' un progetto Firebase, compaiono accesso e sincronizzazione: vedi `ACCOUNT.md`. `src/fondi.ts` unisce i dati di due dispositivi, `src/nuvola.ts` decide quando salvare, `src/servizio.ts` parla con Firebase.
- Senza account i dati si spostano con "Salva una copia" e "Apri una copia" nella pagina Gusto.
- Per provare la scheda del giorno dopo senza aspettare, con `npm run dev`: `sessionStorage.setItem('avanti', '24')` nella console e ricaricare.
- Autori e licenze delle foto: `sito/src/foto.json`, mostrati nella pagina Fonti.

## Foto delle boccette

`scripts/foto_profumi.py` prende la foto dalla pagina prodotto che la fonte collega a ogni profumo e salva in `data/boccette.json` solo gli indirizzi (immagine e pagina). Tra le foto di piu' negozi sceglie la boccetta da sola, di fronte e su sfondo chiaro (`scripts/occhio.py`, con il modello CLIP); la scatola resta solo se non c'e' altro. Le foto scelte a mano stanno in `data/manuale/foto.json`. Se la foto manca, il sito mostra una sagoma vuota. Le marche per tipo di profumeria sono in `sito/src/negozi.ts`.

## Aggiornamento e novita'

`python scripts/aggiorna.py` scarica l'ultima versione della fonte, la controlla e rigenera catalogo e dati del sito; se qualcosa non torna rimette la versione di prima. Su GitHub lo fa ogni notte `.github/workflows/aggiorna.yml`.

La pagina Novita' mostra:
- **uscite** di quest'anno e dello scorso con anno confermato da piu' fonti;
- **appena arrivati**: profumi mai visti prima nella fonte (`data/visti.txt`), per 60 giorni;
- **da confermare**: anno indicato da un solo negozio.

L'etichetta "nuovo" dei negozi non si usa, perche' compare anche su profumi di decenni fa.

`data/catalogo.json` e `sito/public/dati/` non vanno su Git: si rigenerano con lo stesso comando.
