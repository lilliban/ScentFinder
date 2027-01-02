import { useEffect, useMemo, useState } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router'
import { motion } from 'motion/react'
import { carica, caricaBoccette, fotoMie, incorpora, ricordaMie, type Boccette, type Catalogo } from './dati'
import { apri, useStato } from './memoria'
import { avviaNuvola, conAccount, useNuvola } from './nuvola'
import { Dati, FotoNegozi, useNovita } from './contesto'
import { Boccetta } from './pezzi/Boccetta'
import { Oggi } from './pagine/Oggi'
import { Test } from './pagine/Test'
import { Vota } from './pagine/Vota'
import { Voti } from './pagine/Voti'
import { Erbario, Ingrediente } from './pagine/Erbario'
import { SchedaProfumo } from './pagine/SchedaProfumo'
import { Confronto } from './pagine/Confronto'
import { Gusto } from './pagine/Gusto'
import { Parole } from './pagine/Parole'
import { Fonti } from './pagine/Fonti'
import { Promemoria } from './pezzi/Promemoria'
import { UnaNovita } from './pagine/UnaNovita'
import { Porta } from './pagine/Porta'
import { Novita } from './pagine/Novita'
import { Accedi } from './pagine/Accedi'
import { CambiaMio, Miei } from './pagine/Miei'

const VOCI = [['/', 'Prova'], ['/novita', 'Novità'], ['/voti', 'Voti'], ['/erbario', 'Erbario'], ['/gusto', 'Gusto']] as const
const sezione = (p: string) => p.startsWith('/vot') ? '/voti' : p.startsWith('/novita') ? '/novita' : p.startsWith('/erbario') || p.startsWith('/profumo') || p.startsWith('/confronto') || p.startsWith('/parole') ? '/erbario' : p.startsWith('/gusto') || p.startsWith('/miei') || p.startsWith('/accedi') || p.startsWith('/fonti') ? '/gusto' : '/'

function Barra({ percorso }: { percorso: string }) {
  const s = sezione(percorso), { dati } = useNovita(), { novitaViste } = useStato()
  const nuove = !!dati && dati.info.filter(i => i[0] !== 'forse').length > novitaViste
  return (
    <header className="barra">
      <NavLink to="/" className="marchio">ScentFinder</NavLink>
      <nav aria-label="Principale">
        {VOCI.map(([v, t]) => (
          <NavLink key={v} to={v} className={s === v ? 'qui' : ''} aria-current={s === v ? 'page' : undefined}>{t}{v === '/novita' && nuove && <span className="punto"><span className="nascosto">, ce ne sono di nuove</span></span>}
            {s === v && <motion.span layoutId="qui" className="segno" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
          </NavLink>
        ))}
      </nav>
    </header>
  )
}

export function App() {
  const [base, setC] = useState<Catalogo | null>(null), [boccette, setBoccette] = useState<Boccette>(fotoMie), [errore, setErrore] = useState(false), luogo = useLocation()
  const { aggiunti, benvenuto, senzaAccount } = useStato(), nuvola = useNuvola(), c = useMemo(() => base && incorpora(base, aggiunti), [base, aggiunti])
  const { prove } = useStato()
  useEffect(() => { if (c) ricordaMie(boccette, [...new Set(prove.flatMap(p => c.per.get(p.profumo)?.gruppo ?? []))]) }, [c, prove, boccette])
  const avvia = () => { setErrore(false); Promise.all([carica(), apri()]).then(([x]) => { setC(x); avviaNuvola() }).catch(() => setErrore(true)) }
  useEffect(avvia, [])
  // Insieme al catalogo, non dopo: prima quelle in vetrina, poi tutte le altre.
  useEffect(() => { caricaBoccette('boccette').then(a => { setBoccette(o => ({ ...o, ...a })); caricaBoccette('boccette-altre').then(b => setBoccette(o => ({ ...o, ...b, ...a }))) }) }, [])
  useEffect(() => { window.scrollTo(0, 0) }, [luogo.pathname])
  if (errore) return <main className="attesa"><h1 className="t3">Il catalogo non si è caricato</h1><p>Controlla la connessione e riprova. I tuoi voti sono al sicuro sul dispositivo.</p><button className="link" onClick={avvia}>Riprova</button></main>
  if (!c) return <main className="attesa" aria-busy="true"><Boccetta livello={.5} larga={90} onda durata={1.2} /></main>
  // Al primo accesso si aspetta di sapere chi e' e cosa ha gia' salvato, per non richiederlo due volte.
  if (!benvenuto && (!nuvola.pronto || nuvola.prima)) return <main className="attesa" aria-busy="true"><Boccetta livello={.8} larga={110} onda durata={1.6} /><p className="t3" role="status">{nuvola.prima ? 'Cerco i tuoi profumi' : ''}</p></main>
  const chiedeAccesso = conAccount && !benvenuto && !senzaAccount && !nuvola.utente && luogo.pathname === '/'
  const primo = !benvenuto && luogo.pathname === '/', test = luogo.pathname === '/test' || !benvenuto
  return (
    <FotoNegozi.Provider value={boccette}><Dati.Provider value={c}>
      {!test && <Barra percorso={luogo.pathname} />}
      {benvenuto && <Promemoria percorso={luogo.pathname} />}
        <motion.main key={luogo.pathname} className={test ? 'solo' : ''} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .35 }}>
          <Routes location={luogo}>
            <Route path="/" element={chiedeAccesso ? <Accedi primo /> : primo ? <Miei primo /> : <Oggi />} />
            {conAccount && <Route path="/accedi" element={<Accedi />} />}
            <Route path="/porta" element={<Porta />} />
            <Route path="/novita" element={<Novita />} />
            <Route path="/novita/:id" element={<UnaNovita />} />
            <Route path="/miei" element={<Miei />} />
            <Route path="/miei/:id" element={<CambiaMio />} />
            <Route path="/test" element={<Test />} />
            <Route path="/vota/:id" element={<Vota />} />
            <Route path="/voti" element={<Voti />} />
            <Route path="/erbario" element={<Erbario />} />
            <Route path="/erbario/:nota" element={<Ingrediente />} />
            <Route path="/profumo/:id" element={<SchedaProfumo />} />
            <Route path="/confronto/:a/:b" element={<Confronto />} />
            <Route path="/gusto" element={<Gusto />} />
            <Route path="/parole" element={<Parole />} />
            <Route path="/fonti" element={<Fonti />} />
            <Route path="*" element={<Oggi />} />
          </Routes>
        </motion.main>
    </Dati.Provider></FotoNegozi.Provider>
  )
}
