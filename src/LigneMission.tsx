import { useState } from 'react'
import { formatMontant, type ChangementsMission, type Mission } from './data'

type Props = {
  mission: Mission
  onModifier: (id: number, changements: ChangementsMission) => void
  onSupprimer: (id: number) => void
}

type Mode = 'normal' | 'edition' | 'suppression'

function LigneMission({ mission, onModifier, onSupprimer }: Props) {
  const [mode, setMode] = useState<Mode>('normal')
  const [nom, setNom] = useState(mission.nom)
  const [recompense, setRecompense] = useState(mission.recompenseCentimes)

  function commencerEdition() {
    setNom(mission.nom)
    setRecompense(mission.recompenseCentimes)
    setMode('edition')
  }

  function enregistrer() {
    const nomPropre = nom.trim()
    if (nomPropre === '') return
    onModifier(mission.id, { nom: nomPropre, recompenseCentimes: recompense })
    setMode('normal')
  }

  if (mode === 'edition') {
    return (
      <li className="ligne-mission">
        <input
          className="champ"
          type="text"
          aria-label="Nom de la mission"
          value={nom}
          onChange={(e) => setNom(e.target.value)}
        />
        <div className="selecteur">
          <button
            type="button"
            className="pas"
            aria-label="Diminuer la récompense"
            disabled={recompense <= 1}
            onClick={() => setRecompense((r) => Math.max(1, r - 1))}
          >
            −
          </button>
          <span className="selecteur-valeur">{formatMontant(recompense)}</span>
          <button
            type="button"
            className="pas"
            aria-label="Augmenter la récompense"
            onClick={() => setRecompense((r) => r + 1)}
          >
            +
          </button>
        </div>
        <p className="ligne-info">Les gains déjà obtenus ne changent pas.</p>
        <div className="ligne-actions">
          <button type="button" className="bouton-secondaire" onClick={() => setMode('normal')}>
            Annuler
          </button>
          <button type="button" className="bouton-ok" onClick={enregistrer}>
            Enregistrer
          </button>
        </div>
      </li>
    )
  }

  if (mode === 'suppression') {
    return (
      <li className="ligne-mission">
        <p className="ligne-info">
          Supprimer « {mission.nom} » ? Les gains déjà obtenus restent dans la cagnotte
          et dans l'historique.
        </p>
        <div className="ligne-actions">
          <button type="button" className="bouton-secondaire" onClick={() => setMode('normal')}>
            Annuler
          </button>
          <button type="button" className="bouton-danger" onClick={() => onSupprimer(mission.id)}>
            Oui, supprimer
          </button>
        </div>
      </li>
    )
  }

  return (
    <li className="ligne-mission">
      <div className="ligne-haut">
        <span className="ligne-nom">{mission.nom}</span>
        <strong>{formatMontant(mission.recompenseCentimes)}</strong>
        <button
          type="button"
          className="mini"
          aria-label="Modifier la mission"
          onClick={commencerEdition}
        >
          ✏️
        </button>
        <button
          type="button"
          className="mini"
          aria-label="Supprimer la mission"
          onClick={() => setMode('suppression')}
        >
          🗑️
        </button>
      </div>
    </li>
  )
}

export default LigneMission