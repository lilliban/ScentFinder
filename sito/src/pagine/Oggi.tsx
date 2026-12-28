import { useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { MAX_AL_GIORNO, rivelata, tappaAperta } from '../logica'
import { adesso, useStato } from '../memoria'
import { urlFoto, useDati, useOra } from '../contesto'
import { CURIOSITA, delGiorno } from '../curiosita'
import { Bottone, DOLCE } from '../pezzi/comuni'

export const stessoGiorno = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString()

export function Oggi() {
  const vai = useNavigate(), c = useDati(), { prove } = useStato(), ora = useOra()
  const k = delGiorno(adesso()), f = CURIOSITA[k]
  const oggi = prove.filter(p => p.motivo !== 'mio' && p.motivo !== 'ricordo' && stessoGiorno(p.inizio, ora)).length, resta = MAX_AL_GIORNO - oggi
  const daVotare = prove.filter(p => tappaAperta(p, ora)).at(-1)
  const nuove = prove.filter(p => rivelata(p, ora) && !p.vista)
  const nome = (id: string) => c.per.get(id)?.nome ?? 'il profumo'
  return (
    <div className="oggi">
      <motion.img className="fiore" src={urlFoto(k)} alt={f.nome} initial={{ scale: 1.08, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.2, ease: DOLCE }} />
      <div className="sotto">
        <h1 className="t1">Prova un profumo</h1>
        <p className="curiosita">Ti dico io quale cercare in negozio. Tu lo annusi e lo voti, il giorno dopo scopri cosa c’è dentro.</p>
        <div className="azioni">
          {nuove.length > 0 && <Bottone onClick={() => vai(`/profumo/${encodeURIComponent(nuove[0].profumo)}`)}>Scopri {nome(nuove[0].profumo)}</Bottone>}
          {daVotare && <Bottone onClick={() => vai('/vota/' + daVotare.id)}>Risenti e vota {nome(daVotare.profumo)}</Bottone>}
          <p className="piccolo-testo tenue centro">{resta > 0 ? `Oggi puoi ancora provarne ${resta}` : 'Per oggi basta così: dopo tre profumi il naso si stanca.'}</p>
          <Bottone pieno disabled={resta <= 0} onClick={() => vai('/test')}>Trova il profumo da provare</Bottone>
          <button className="link" onClick={() => vai('/miei')}>Ne ho annusato un altro</button>
        </div>
        <p className="piccolo-testo tenue nota-foto"><span className="medio">{f.nome}.</span> {f.testo}</p>
      </div>
    </div>
  )
}
