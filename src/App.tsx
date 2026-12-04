import { useEffect, useRef, useState } from 'react'
import {
  formatMontant,
  COULEURS,
  type ChangementsMission,
  type ChangementsPersonnage,
  type Mission,
  type Personnage,
} from './data'
import {
  basculerMissionEnBase,
  chargerDonnees,
  insererMission,
  insererPersonnage,
  mettreAJourMission,
  mettreAJourPersonnage,
  supprimerMissionEnBase,
  type Donnees,
  type MissionFaite,
} from './donnees'
import { supabase } from './supabase'
import type { Mouvement } from './historique'
import CodePin from './CodePin'
import Authentification from './Authentification'
import EspaceParents from './EspaceParents'
import Historique from './Historique'
import './missions.css'
import './parents.css'
import './historique.css'

function messageErreur(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}

function Application() {
  const [personnageId, setPersonnageId] = useState<number | null>(null)
  const [vue, setVue] = useState<'missions' | 'historique'>('missions')
  const [personnages, setPersonnages] = useState<Personnage[]>([])
  const [missions, setMissions] = useState<Mission[]>([])
  const [missionsFaites, setMissionsFaites] = useState<MissionFaite[]>([])
  const [historique, setHistorique] = useState<Mouvement[]>([])
  const [parents, setParents] = useState<'non' | 'pin' | 'ouvert'>('non')
  const [chargement, setChargement] = useState(true)
  const [erreurChargement, setErreurChargement] = useState('')

  // Un minuteur par personnage, pour n'enregistrer le prénom qu'une fois la saisie terminée
  const minuteurs = useRef<Record<number, number>>({})
  // Nombre de cochages en cours d'enregistrement
  const cochagesEnCours = useRef(0)

  function appliquerDonnees(donnees: Donnees) {
    setPersonnages(donnees.personnages)
    setMissions(donnees.missions)
    setMissionsFaites(donnees.missionsFaites)
    setHistorique(donnees.historique)
  }

  // Remet l'affichage d'après la base
  async function synchroniser() {
    try {
      appliquerDonnees(await chargerDonnees())
    } catch {
      // Si même le rechargement échoue, on garde l'affichage actuel
    }
  }

  // Au démarrage : on lit les données dans Supabase
  useEffect(() => {
    let actif = true

    chargerDonnees()
      .then((donnees) => {
        if (!actif) return
        appliquerDonnees(donnees)
        setChargement(false)
      })
      .catch((e: Error) => {
        if (!actif) return
        setErreurChargement(e.message)
        setChargement(false)
      })

    return () => {
      actif = false
    }
  }, [])

  // Si un enregistrement échoue : on prévient, puis on remet l'affichage d'après la base
  async function rechargerApresErreur(e: unknown) {
    window.alert(`L'enregistrement a échoué : ${messageErreur(e)}`)
    await synchroniser()
  }

  function basculerMission(mission: Mission) {
    const faite = missionsFaites.find((f) => f.missionId === mission.id)
    const dateIso = new Date().toISOString()

    // Si on décoche, on retire exactement ce qui avait été gagné à l'époque
    const montant = faite ? -faite.gainCentimes : mission.recompenseCentimes

    // 1. L'écran change tout de suite
    setMissionsFaites((actuelles) =>
      faite
        ? actuelles.filter((f) => f.missionId !== mission.id)
        : [
            ...actuelles,
            { missionId: mission.id, gainCentimes: mission.recompenseCentimes },
          ],
    )

    setPersonnages((actuels) =>
      actuels.map((p) =>
        p.id === mission.personnageId
          ? { ...p, soldeCentimes: p.soldeCentimes + montant }
          : p,
      ),
    )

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

    // 2. La base enregistre (cochage + cagnotte + historique d'un seul bloc)
    cochagesEnCours.current += 1
    basculerMissionEnBase(mission.id)
      .catch((e: unknown) => {
        window.alert(`L'enregistrement a échoué : ${messageErreur(e)}`)
      })
      .finally(() => {
        cochagesEnCours.current -= 1
        // 3. Quand tous les cochages sont terminés, on s'aligne sur la base
        if (cochagesEnCours.current === 0) {
          void synchroniser()
        }
      })
  }

  async function ajouterMission(
    nom: string,
    personnageId: number,
    recompenseCentimes: number,
  ) {
    try {
      const mission = await insererMission(nom, personnageId, recompenseCentimes)
      setMissions((actuelles) => [...actuelles, mission])
    } catch (e) {
      await rechargerApresErreur(e)
    }
  }

  function modifierMission(id: number, changements: ChangementsMission) {
    setMissions((actuelles) =>
      actuelles.map((m) => (m.id === id ? { ...m, ...changements } : m)),
    )
    mettreAJourMission(id, changements).catch(rechargerApresErreur)
  }

  function supprimerMission(id: number) {
    setMissions((actuelles) => actuelles.filter((m) => m.id !== id))
    setMissionsFaites((actuelles) => actuelles.filter((f) => f.missionId !== id))
    supprimerMissionEnBase(id).catch(rechargerApresErreur)
  }

  async function ajouterPersonnage(prenom: string, avatar: string) {
    const couleur = COULEURS[personnages.length % COULEURS.length]
    try {
      const nouveau = await insererPersonnage(prenom, avatar, couleur)
      setPersonnages((actuels) => [...actuels, nouveau])
    } catch (e) {
      await rechargerApresErreur(e)
    }
  }

  function modifierPersonnage(id: number, changements: ChangementsPersonnage) {
    // L'affichage change tout de suite
    setPersonnages((actuels) =>
      actuels.map((p) => (p.id === id ? { ...p, ...changements } : p)),
    )

    if (changements.prenom !== undefined) {
      // Prénom : on attend que la saisie s'arrête, et on n'enregistre jamais un prénom vide
      const prenom = changements.prenom.trim()
      window.clearTimeout(minuteurs.current[id])
      if (prenom === '') return
      minuteurs.current[id] = window.setTimeout(() => {
        mettreAJourPersonnage(id, { prenom }).catch(rechargerApresErreur)
      }, 600)
    } else {
      // Avatar, archivage : on enregistre tout de suite
      mettreAJourPersonnage(id, changements).catch(rechargerApresErreur)
    }
  }

  async function deconnecter() {
    await supabase.auth.signOut()
  }

  function retourAccueil() {
    setPersonnageId(null)
    setVue('missions')
  }

  if (chargement) {
    return (
      <main>
        <p className="vide">Chargement…</p>
      </main>
    )
  }

  if (erreurChargement !== '') {
    return (
      <main>
        <h1>🐷 Ma petite cagnotte</h1>
        <p className="vide">Impossible de charger les données : {erreurChargement}</p>
        <button className="ajouter" onClick={() => window.location.reload()}>
          Réessayer
        </button>
      </main>
    )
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
        onDeconnexion={deconnecter}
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