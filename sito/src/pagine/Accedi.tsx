import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { cambia, useStato } from '../memoria'
import { conGoogle, elimina, entra, esci, messaggio, registra, reimposta, sincronizza, useNuvola } from '../nuvola'
import { orario, urlFoto } from '../contesto'
import { Bottone, DOLCE } from '../pezzi/comuni'

export function Accedi({ primo = false }: { primo?: boolean }) {
  const vai = useNavigate(), [nuovo, setNuovo] = useState(primo), [email, setEmail] = useState(''), [parola, setParola] = useState('')
  const [errore, setErrore] = useState<string | null>(null), [avviso, setAvviso] = useState(''), [attesa, setAttesa] = useState(false)
  const prova = async (f: () => Promise<void>) => {
    setErrore(null); setAvviso(''); setAttesa(true)
    try { await f(); if (!primo) vai('/gusto', { replace: true }) } catch (e) { setErrore(messaggio(e)); setAttesa(false) }
  }
  const invia = (e: FormEvent) => {
    e.preventDefault(); if (attesa) return
    if (nuovo && parola.length < 8) return setErrore('Usa una password di almeno 8 caratteri.')
    prova(() => (nuovo ? registra : entra)(email.trim(), parola))
  }
  const dimenticata = async () => {
    setErrore(null); setAvviso('')
    if (!email.trim()) return setErrore('Scrivi prima la tua email qui sopra.')
    try { await reimposta(email.trim()); setAvviso('Se c’è un account con questa email, tra poco ricevi il link per cambiare password.') } catch (e) { setErrore(messaggio(e)) }
  }
  return (
    <div className="oggi accedi">
      <motion.img className="fiore" src={urlFoto('rosa')} alt="" initial={{ scale: 1.08, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.2, ease: DOLCE }} />
      <div className="sotto">
        <h1 className="t1">{primo ? 'ScentFinder' : nuovo ? 'Crea il tuo account' : 'Accedi'}</h1>
        <p>I tuoi profumi e i tuoi voti, uguali sul telefono e sul PC.</p>
        <form onSubmit={invia}>
          <input className="campo" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" aria-label="Email" />
          <input className="campo" type="password" required autoComplete={nuovo ? 'new-password' : 'current-password'} value={parola} onChange={e => setParola(e.target.value)} placeholder={nuovo ? 'Password, almeno 8 caratteri' : 'Password'} aria-label="Password" />
          {errore && <p role="alert" className="medio">{errore}</p>}{avviso && <p role="status">{avviso}</p>}
          <Bottone pieno invia disabled={attesa}>{attesa ? 'Un momento' : nuovo ? 'Crea account' : 'Accedi'}</Bottone>
          <Bottone disabled={attesa} onClick={() => prova(conGoogle)}>Continua con Google</Bottone>
        </form>
        <div className="fondo"><button className="link" onClick={() => { setNuovo(!nuovo); setErrore(null) }}>{nuovo ? 'Ho già un account' : 'Crea un account'}</button>
          {!nuovo && <button className="link" onClick={dimenticata}>Password dimenticata</button>}
          <button className="link" onClick={() => primo ? cambia(s => ({ ...s, senzaAccount: true })) : vai(-1)}>{primo ? 'Continua senza account' : 'Torna indietro'}</button></div>
      </div>
    </div>
  )
}

/** Nella pagina Gusto: che account e' in uso e se i voti sono al sicuro. */
export function Account() {
  const vai = useNavigate(), { utente, fase, ultimo } = useNuvola(), { prove } = useStato(), [m, setM] = useState(''), [chiede, setChiede] = useState(false), [attesa, setAttesa] = useState(false)
  if (!utente) return <><p className="tenue">Per ora voti e foto stanno solo su questo dispositivo. Con un account li ritrovi anche sull’altro.</p><Bottone onClick={() => vai('/accedi')}>Accedi o crea un account</Bottone></>
  const fai = async (f: () => Promise<string>) => { setAttesa(true); setM(''); try { setM(await f()) } catch (e) { setM(messaggio(e) ?? '') } setAttesa(false) }
  return (
    <>
      <p>{utente.email}</p>
      <p className="tenue" role="status">{fase === 'salvo' ? 'Sto salvando online' : fase === 'errore' ? 'Non riesco a salvare online. I voti sono al sicuro qui e riprovo appena torna la rete.' : ultimo ? `Tutto salvato online alle ${orario(ultimo)}` : ''}</p>
      <div className="fondo">{fase === 'errore' && <button className="link" onClick={() => sincronizza()}>Riprova adesso</button>}
        <button className="link" disabled={attesa} onClick={() => fai(async () => await esci() ? (vai('/'), '') : 'Non esco ancora: alcuni voti non sono stati salvati online. Riprova con la rete attiva.')}>Esci</button>
        <button className="link" disabled={attesa} onClick={() => setChiede(!chiede)}>Elimina account</button></div>
      {chiede && <div className="conferma"><p>Cancello per sempre l’account e {prove.length === 1 ? 'il profumo salvato' : `i ${prove.length} profumi salvati`} online. Su questo dispositivo restano.</p><Bottone disabled={attesa} onClick={() => fai(async () => { await elimina(); setChiede(false); return 'Account eliminato.' })}>Elimina per sempre</Bottone></div>}
      {m && <p role="alert">{m}</p>}
    </>
  )
}
