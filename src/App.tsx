import { useState } from 'react'
import {
  personnages as personnagesDeDepart,
  missions as missionsDeDepart,
  formatMontant,
  COULEURS,
  type ChangementsMission,
  type ChangementsPersonnage,
  type Mission,
  type Personnage,
} from './data'
import type { Mouvement } from './historique'
import CodePin from './CodePin'
import Authentification from './Authentification'
import EspaceParents from './EspaceParents'
import Historique from './Historique'
import './missions.css'
import './parents.css'
import './historique.css'

// Une mission cochée, avec le gain réellement obtenu à ce moment-là
type MissionFaite = { missionId: number; gainCentimes: number }

function Application() {
  const [personnageId, setPersonnageId] = useState<number | null>(null)
  const [vue, setVue] = useState<'missions' | 'historique'>('missions')
  const [personnages, setPersonnages] = useState<Personnage[]>(personnagesDeDepart)
  const [missions, setMissions] = useState<Mission[]>(missionsDeDepart)
  const [missionsFaites, setMissionsFaites] = useState<MissionFaite[]>([])
  const [historique, setHistorique] = useState<Mouvement[]>([])
  const [parents, setParents] = useState<'non' | 'pin' | 'ouvert'>('non')

  function basculerMission(mission: Mission) {
    const faite = missionsFaites.find((f) => f.missionId === mission.id)
    const dateIso = new Date().toISOString()

    // Si on décoche, on retire exactement ce qui avait été gagné à l'époque
    const montant = faite ? -faite.gainCentimes : mission.recompenseCentimes

    setMissionsFaites((actuelles) =>
      faite
        ? actuelles.filter((f) => f.missionId !== mission.id)
        : [
            ...actuelles,
            { missionId: mission.id, gainCentimes: mission.recompenseCentimes },
          ],
    )

    // La cagnotte du personnage est mise à jour directement
    setPersonnages((actuels) =>
      actuels.map((p) =>
        p.id === mission.personnageId
          ? { ...p, soldeCentimes: p.soldeCentimes + montant }
          : p,
      ),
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
          montantCentimes: montant,
        },
      ]
    })
  }

  function ajouterMission(nom: string, personnageId: number, recompenseCentimes: number) {
    setMissions((actuelles) => {
      const nouvelId = Math.max(0, ...actuelles.map((m) => m.id)) + 1
      return [...actuelles, { id: nouvelId, personnageId, nom, recompenseCentimes }]
    })
  }

  function modifierMission(id: number, changements: ChangementsMission) {
    setMissions((actuelles) =>
      actuelles.map((m) => (m.id === id ? { ...m, ...changements } : m)),
    )
  }

  function supprimerMission(id: number) {
    setMissions((actuelles) => actuelles.filter((m) => m.id !== id))
    setMissionsFaites((actuelles) => actuelles.filter((f) => f.missionId !== id))
  }

  function ajouterPersonnage(prenom: string, avatar: string) {
    setPersonnages((actuels) => {
      const nouvelId = Math.max(0, ...actuels.map((p) => p.id)) + 1
      const couleur = COULEURS[actuels.length % COULEURS.length]
      return [
        ...actuels,
        { id: nouvelId, prenom, avatar, couleur, soldeCentimes: 0, archive: false },
      ]
    })
  }

  function modifierPersonnage(id: number, changements: ChangementsPersonnage) {
    setPersonnages((actuels) =>
      actuels.map((p) => (p.id === id ? { ...p, ...changements } : p)),
    )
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
        onModifierMission={modifierMission}
        onSupprimerMission={supprimerMission}
        onAjouterPersonnage={ajouterPersonnage}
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
    const solde = personnage.soldeCentimes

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
              const faite = missionsFaites.some((f) => f.missionId === m.id)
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

      {actifs.length === 0 && (
        <p className="vide">
          Aucun personnage pour le moment. Ouvre l'espace parents pour en ajouter un.
        </p>
      )}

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
              <span className="montant">{formatMontant(p.soldeCentimes)}</span>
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

function App() {
  return (
    <Authentification>
      <Application />
    </Authentification>
  )
}

export default App