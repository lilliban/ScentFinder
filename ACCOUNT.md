# Attivare l'account e la sincronizzazione

Servono circa 10 minuti e un account Google. Si usa il piano gratuito **Spark**: non chiede la carta. Se Firebase propone di passare a Blaze, non serve.

I nomi nella console possono cambiare un po': il senso resta questo.

## 1. Crea il progetto
1. Apri https://console.firebase.google.com ed entra con il tuo account Google.
2. Crea un progetto e chiamalo `scentfinder`.
3. Google Analytics non serve: disattivalo.

## 2. Attiva l'accesso
1. Nel menu apri **Authentication** e premi **Inizia**.
2. In **Metodo di accesso** attiva **Email/password** (solo la prima voce, non il link via email).
3. Aggiungi **Google**, attivalo e scegli la tua email come contatto di assistenza.

## 3. Crea il database
1. Nel menu apri **Firestore Database** e premi **Crea database**. Se chiede l'edizione, scegli **Standard**.
2. Scegli una posizione in Europa, per esempio `eur3`. Non si puo' cambiare dopo.
3. Scegli la **modalita' di produzione**.
4. Apri la scheda **Regole**, cancella tutto, incolla il contenuto di `sito/firestore.rules` e premi **Pubblica**.

Questo passo protegge i voti: ogni account legge solo i propri.

## 4. Collega il sito
1. Vai in **Impostazioni progetto** (l'ingranaggio), poi **Le tue app**, e scegli l'icona web `</>`.
2. Chiamala `ScentFinder`. Per ora non attivare Hosting.
3. Firebase mostra un blocco `firebaseConfig`. Copia i valori di `apiKey`, `authDomain`, `projectId` e `appId` in `sito/src/firebase.ts`, tra gli apici, e salva.

Questi quattro valori non sono segreti. Non condividere invece password o file di tipo "service account".

## 5. Prova
Apri il sito: compare la pagina di accesso. Crea l'account, aggiungi un profumo e controlla in **Gusto** che ci sia scritto "Tutto salvato online".

Sul telefono funzionera' quando il sito sara' pubblicato online.
