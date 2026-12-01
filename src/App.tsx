import { useState } from 'react'
import {
  personnages as personnagesDeDepart,
  missions as missionsDeDepart,
  formatMontant,
  type ChangementsPersonnage,
  type Mission,
  type Personnage,
} from './data'
import type { Mouvement } from './historique'
import CodePin from './CodePin'
import EspaceParents from './EspaceParents'
import Historique from './Historique'
import './missions.css'
import './parents.css'
import './historique.css'

function App() {
  const [personnageId, setPersonnageId] = useState<number | null>(null)
  const [vue, setVue] = useState<'missions' | 'historique'>('missions')
  const [personnages, setPersonnages] = useState<Personnage[]>(personnagesDeDepart)
  const [missions, setMissions] = useState<Mission[]>(missionsDeDepart)
  const [missionsFaites, setMissionsFaites] = useState<number[]>([])
  const [historique, setHistorique] = useState<Mouvement[]>([])
  const [parents, setParents] = useState<'non' | 'pin' | 'ouvert'>('non')

  function basculerMission(mission: Mission) {
    const dejaFaite = missionsFaites.includes(mission.id)
    const dateIso = new Date().toISOString()

    setMissionsFaites((actuelles) =>
      dejaFaite
        ? actuelles.filter((id) => id !== mission.id)
        : [...actuelles, mission.id],
    )

    // On ajoute une ligne au journal : un gain, ou une annulation (montant négatif)
    setHistorique((actuel) => {
      const nouvelId = Math.max(0, ...actuel.map((e) => e.id)) + 1
      return [
        ...actuel,
        {
          id: nouvelId,
          personnageId: mission.personnageId,
          dateIso,
          libelle: mission.nom,
          montantCentimes: dejaFaite
            ? -mission.recompenseCentimes
            : mission.recompenseCentimes,
        },
      ]
    })
  }

  function ajouterMission(nom: string, personnageId: number) {
    // Tirage au sort unique, au moment de la création : de 1 à 10 centimes
    const recompenseCentimes = Math.floor(Math.random() * 10) + 1

    setMissions((actuelles) => {
      const nouvelId = Math.max(0, ...actuelles.map((m) => m.id)) + 1
      return [...actuelles, { id: nouvelId, personnageId, nom, recompenseCentimes }]
    })
  }

  function modifierPersonnage(id: number, changements: ChangementsPersonnage) {
    setPersonnages((actuels) =>
      actuels.map((p) => (p.id === id ? { ...p, ...changements } : p)),
    )
  }

  function soldeDe(p: Personnage): number {
    const gains = missions
      .filter((m) => m.personnageId === p.id && missionsFaites.includes(m.id))
      .reduce((total, m) => total + m.recompenseCentimes, 0)
    return p.soldeCentimes + gains
  }

  function retourAccueil() {
    setPersonnageId(null)
    setVue('missions')
  }

  if (parents === 'pin') {
    return (
      <CodePin
        onValide={() => setParents('ouvert')}
        onRetour={() => setParents('non')}
      />
    )
  }

  if (parents === 'ouvert') {
    return (
      <EspaceParents
        personnages={personnages}
        missions={missions}
        onAjouter={ajouterMission}
        onModifierPersonnage={modifierPersonnage}
        onSortir={() => setParents('non')}
      />
    )
  }

  const actifs = personnages.filter((p) => !p.archive)
  const personnage = actifs.find((p) => p.id === personnageId)

  if (personnage) {
    const sesMissions = missions.filter((m) => m.personnageId === personnage.id)
    const sesMouvements = historique.filter((e) => e.personnageId === personnage.id)
    const solde = soldeDe(personnage)

    return (
      <main>
        <button className="retour" onClick={retourAccueil}>
          ← Retour
        </button>

        <div className="entete" style={{ backgroundColor: personnage.couleur }}>
          <span className="avatar">{personnage.avatar}</span>
          <span className="prenom">{personnage.prenom}</span>
          <span key={solde} className="montant rebond">
            {formatMontant(solde)}
          </span>
        </div>

        <div className="onglets">
          <button
            className={vue === 'missions' ? 'onglet actif' : 'onglet'}
            onClick={() => setVue('missions')}
          >
            ✅ Missions
          </button>
          <button
            className={vue === 'historique' ? 'onglet actif' : 'onglet'}
            onClick={() => setVue('historique')}
          >
            📜 Historique
          </button>
        </div>

        {vue === 'missions' ? (
          <ul className="missions">
            {sesMissions.map((m) => {
              const faite = missionsFaites.includes(m.id)
              return (
                <li key={m.id}>
                  <button
                    className={faite ? 'mission faite' : 'mission'}
                    onClick={() => basculerMission(m)}
                  >
                    <span className="case">{faite ? '✓' : ''}</span>
                    <span className="mission-nom">{m.nom}</span>
                    <span className="mission-gain">
                      +{formatMontant(m.recompenseCentimes)}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <Historique mouvements={sesMouvements} />
        )}
      </main>
    )
  }

  return (
    <main>
      <h1>🐷 Ma petite cagnotte</h1>
      <p className="sous-titre">Qui veut gagner des pièces aujourd'hui ?</p>

      <ul className="cartes">
        {actifs.map((p) => (
          <li key={p.id}>
            <button
              className="carte"
              style={{ backgroundColor: p.couleur }}
              onClick={() => setPersonnageId(p.id)}
            >
              <span className="avatar">{p.avatar}</span>
              <span className="prenom">{p.prenom}</span>
              <span className="montant">{formatMontant(soldeDe(p))}</span>
              <span className="voir">Mes missions →</span>
            </button>
          </li>
        ))}
      </ul>

      <button className="lien-parents" onClick={() => setParents('pin')}>
        🔒 Espace parents
      </button>
    </main>
  )
}

export default App