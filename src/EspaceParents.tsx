import { useState, type FormEvent } from 'react'
import {
  formatMontant,
  type ChangementsMission,
  type ChangementsPersonnage,
  type Mission,
  type Personnage,
} from './data'
import AjoutPersonnage from './AjoutPersonnage'
import GestionPersonnages from './GestionPersonnages'
import LigneMission from './LigneMission'
import './parents.css'
import './gestion.css'
import RetraitCagnotte from './RetraitCagnotte'
import type { ResultatRetrait } from './donnees'

type Props = {
  personnages: Personnage[]
  missions: Mission[]
  onAjouter: (nom: string, personnageId: number, recompenseCentimes: number) => void
  onModifierMission: (id: number, changements: ChangementsMission) => void
  onSupprimerMission: (id: number) => void
  onAjouterPersonnage: (prenom: string, avatar: string) => void
  onModifierPersonnage: (id: number, changements: ChangementsPersonnage) => void
  onDeconnexion: () => void
  onChangerCode: () => void
  onRetirerCagnotte: (
    personnageId: number,
    montantCentimes: number,
    motif: string,
  ) => Promise<ResultatRetrait>
  onSortir: () => void
}

function EspaceParents({
  personnages,
  missions,
  onAjouter,
  onModifierMission,
  onSupprimerMission,
  onAjouterPersonnage,
  onModifierPersonnage,
  onDeconnexion,
  onChangerCode,
  onRetirerCagnotte,
  onSortir,
}: Props) {
  const actifs = personnages.filter((p) => !p.archive)
  const [nom, setNom] = useState('')
  const [personnageId, setPersonnageId] = useState(actifs[0]?.id ?? 0)
  const [recompense, setRecompense] = useState(5)

  // Si le personnage choisi vient d'être archivé, on prend le premier actif
  const idChoisi = actifs.some((p) => p.id === personnageId)
    ? personnageId
    : (actifs[0]?.id ?? 0)

  function valider(evenement: FormEvent) {
    evenement.preventDefault()
    const nomPropre = nom.trim()
    if (nomPropre === '' || actifs.length === 0) return
    onAjouter(nomPropre, idChoisi, recompense)
    setNom('')
    setRecompense(5)
  }

  function demanderDeconnexion() {
    const ok = window.confirm(
      "Se déconnecter de cet appareil ? Il faudra ressaisir l'adresse e-mail et le mot de passe de la famille.",
    )
    if (ok) onDeconnexion()
  }

  return (
    <main>
      <button className="retour" onClick={onSortir}>
        ← Quitter
      </button>

      <h1>🔓 Espace parents</h1>

      {actifs.length === 0 ? (
        <p className="vide">
          Aucun personnage actif pour le moment. Ajoutes-en un ci-dessous, ou
          réactive un personnage archivé, pour pouvoir créer des missions.
        </p>
      ) : (
        <form className="formulaire" onSubmit={valider}>
          <h2>Nouvelle mission</h2>

          <label htmlFor="nom-mission">Nom de la mission</label>
          <input
            id="nom-mission"
            className="champ"
            type="text"
            placeholder="Ex : Arroser les plantes"
            value={nom}
            onChange={(e) => setNom(e.target.value)}
          />

          <label htmlFor="qui">Pour qui ?</label>
          <select
            id="qui"
            className="champ"
            value={idChoisi}
            onChange={(e) => setPersonnageId(Number(e.target.value))}
          >
            {actifs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.avatar} {p.prenom}
              </option>
            ))}
          </select>

          <label>Récompense</label>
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

          <button className="ajouter" type="submit">
            ➕ Ajouter la mission
          </button>
        </form>
      )}
      
      {actifs.length > 0 && (
        <RetraitCagnotte personnages={actifs} onRetirer={onRetirerCagnotte} />
      )}
      <AjoutPersonnage onAjouter={onAjouterPersonnage} />

      <GestionPersonnages personnages={personnages} onModifier={onModifierPersonnage} />

      <h2>Les missions de la famille</h2>
      {actifs.map((p) => {
        const sesMissions = missions.filter((m) => m.personnageId === p.id)
        return (
          <section key={p.id} className="bloc" style={{ backgroundColor: p.couleur }}>
            <h3>
              {p.avatar} {p.prenom}
            </h3>
            {sesMissions.length === 0 ? (
              <p className="vide">Aucune mission pour le moment</p>
            ) : (
              <ul>
                {sesMissions.map((m) => (
                  <LigneMission
                    key={m.id}
                    mission={m}
                    onModifier={onModifierMission}
                    onSupprimer={onSupprimerMission}
                  />
                ))}
              </ul>
            )}
          </section>
        )
      })}

      <button className="lien-parents" onClick={onChangerCode}>
        🔑 Changer le code des parents
      </button>

      <button className="lien-parents" onClick={demanderDeconnexion}>
        🚪 Se déconnecter de cet appareil
      </button>
    </main>
  )
}

export default EspaceParents