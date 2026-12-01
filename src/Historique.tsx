import { formatMontant } from './data'
import { formatDate, type Mouvement } from './historique'
import './historique.css'

type Props = {
  mouvements: Mouvement[]
}

function Historique({ mouvements }: Props) {
  if (mouvements.length === 0) {
    return (
      <p className="journal-vide">
        Rien pour l'instant : coche une mission pour commencer ! 🎯
      </p>
    )
  }

  const recents = [...mouvements].reverse()

  return (
    <ul className="journal">
      {recents.map((m) => {
        const annule = m.montantCentimes < 0
        return (
          <li key={m.id} className={annule ? 'ligne annule' : 'ligne'}>
            <div>
              <span className="ligne-nom">
                {annule ? 'Annulation : ' : ''}
                {m.libelle}
              </span>
              <span className="ligne-date">{formatDate(m.dateIso)}</span>
            </div>
            <strong className="ligne-montant">
              {annule ? '' : '+'}
              {formatMontant(m.montantCentimes)}
            </strong>
          </li>
        )
      })}
    </ul>
  )
}

export default Historique