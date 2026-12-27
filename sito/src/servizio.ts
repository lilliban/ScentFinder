import { initializeApp } from 'firebase/app'
import { GoogleAuthProvider, connectAuthEmulator, createUserWithEmailAndPassword, deleteUser, getAuth, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth'
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, runTransaction, serverTimestamp, setDoc } from 'firebase/firestore/lite'
import { VUOTO, type Stato } from './fondi'

/** Tutto cio' che parla con Firebase sta qui e si scarica solo se serve. */
export function crea(config: Record<string, string>, emulatore: boolean) {
  const app = initializeApp(emulatore ? { apiKey: 'demo', projectId: 'demo-scentfinder', authDomain: 'localhost' } : config), auth = getAuth(app), db = getFirestore(app)
  auth.languageCode = 'it'
  if (emulatore) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8080) }
  const rif = (uid: string) => doc(db, 'utenti', uid), foto = (uid: string) => collection(db, 'utenti', uid, 'foto'), una = (uid: string, g: string) => doc(foto(uid), encodeURIComponent(g))
  // Firestore non accetta elenchi dentro elenchi: lo stato viaggia come testo.
  const da = (t: unknown): Stato | null => typeof t === 'string' ? { ...VUOTO, ...JSON.parse(t) } : null
  return {
    ascolta: (f: (u: { uid: string; email: string } | null) => void) => onAuthStateChanged(auth, u => f(u && { uid: u.uid, email: u.email ?? '' })),
    entra: async (e: string, p: string) => { await signInWithEmailAndPassword(auth, e, p) },
    registra: async (e: string, p: string) => { await createUserWithEmailAndPassword(auth, e, p) },
    google: async () => { await signInWithPopup(auth, new GoogleAuthProvider()) },
    reimposta: (e: string) => sendPasswordResetEmail(auth, e),
    esci: () => signOut(auth),
    leggi: async (uid: string) => da((await getDoc(rif(uid))).data()?.stato),
    /** Legge e scrive in un colpo solo: se intanto scrive un altro dispositivo, Firebase rifa' il giro. */
    aggiorna: (uid: string, f: (s: Stato | null) => Stato | null) => runTransaction(db, async t => {
      const o = da((await t.get(rif(uid))).data()?.stato), nuovo = f(o)
      if (nuovo) t.set(rif(uid), { stato: JSON.stringify(nuovo), agg: serverTimestamp() })
      return (nuovo ?? o)!
    }),
    leggiFoto: async (uid: string, g: string) => (await getDoc(una(uid, g))).data()?.dati as string | undefined,
    mettiFoto: (uid: string, g: string, dati: string) => setDoc(una(uid, g), { dati }),
    togliFoto: (uid: string, g: string) => deleteDoc(una(uid, g)),
    elimina: async (uid: string) => {
      const u = auth.currentUser!
      // Firebase cancella solo chi e' entrato da poco: meglio saperlo prima di toccare i dati.
      if (Date.now() - Date.parse(u.metadata.lastSignInTime ?? '') > 4 * 60_000) throw { code: 'auth/requires-recent-login' }
      for (const d of (await getDocs(foto(uid))).docs) await deleteDoc(d.ref)
      await deleteDoc(rif(uid)); await deleteUser(u)
    },
  }
}
export type Servizio = ReturnType<typeof crea>
