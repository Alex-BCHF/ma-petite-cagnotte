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
  aujourdhui,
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
import { useSignaler } from './notificationsContexte'
import type { Mouvement } from './historique'
import CodePin from './CodePin'
import Authentification from './Authentification'
import EspaceParents from './EspaceParents'
import Historique from './Historique'
import Notifications from './Notifications'
import './missions.css'
import './parents.css'
import './historique.css'

function messageErreur(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}

function Application() {
  const signaler = useSignaler()

  const [personnageId, setPersonnageId] = useState<number | null>(null)
  const [vue, setVue] = useState<'missions' | 'historique'>('missions')
  const [personnages, setPersonnages] = useState<Personnage[]>([])
  const [missions, setMissions] = useState<Mission[]>([])
  const [missionsFaites, setMissionsFaites] = useState<MissionFaite[]>([])
  const [historique, setHistorique] = useState<Mouvement[]>([])
  const [parents, setParents] = useState<'non' | 'pin' | 'ouvert' | 'changer'>('non')
  const [chargement, setChargement] = useState(true)
  const [erreurChargement, setErreurChargement] = useState('')

  // Un minuteur par personnage, pour n'enregistrer le prénom qu'une fois la saisie terminée
  const minuteurs = useRef<Record<number, number>>({})
  // Nombre de cochages en cours d'enregistrement
  const cochagesEnCours = useRef(0)
  // Jour et heure du dernier chargement depuis la base
  const jourCharge = useRef(aujourdhui())
  const heureCharge = useRef(Date.now())

  function appliquerDonnees(donnees: Donnees) {
    setPersonnages(donnees.personnages)
    setMissions(donnees.missions)
    setMissionsFaites(donnees.missionsFaites)
    setHistorique(donnees.historique)
    jourCharge.current = aujourdhui()
    heureCharge.current = Date.now()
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

  // Retour sur l'appli et changement de jour : on relit la base
  useEffect(() => {
    // Pendant que les parents modifient des réglages, on ne touche à rien
    if (parents !== 'non') return

    function auRetour() {
      if (document.visibilityState !== 'visible') return
      if (cochagesEnCours.current > 0) return
      const absentLongtemps = Date.now() - heureCharge.current > 30000
      if (absentLongtemps || aujourdhui() !== jourCharge.current) {
        void synchroniser()
      }
    }

    function verifierJour() {
      if (cochagesEnCours.current > 0) return
      if (aujourdhui() !== jourCharge.current) {
        void synchroniser()
      }
    }

    document.addEventListener('visibilitychange', auRetour)
    const minuteur = window.setInterval(verifierJour, 60000)

    return () => {
      document.removeEventListener('visibilitychange', auRetour)
      window.clearInterval(minuteur)
    }
  }, [parents])

  function texteEchec(e: unknown): string {
    return `Le changement n'a pas pu être enregistré (${messageErreur(e)}).`
  }

  // Vérifie la connexion avant une action qui écrit dans la base
  function connexionOk(): boolean {
    if (navigator.onLine) return true
    signaler("Pas de connexion internet : ce changement n'a pas été fait.")
    return false
  }

  // Si un enregistrement échoue : on prévient, puis on remet l'affichage d'après la base
  async function rechargerApresErreur(e: unknown) {
    signaler(texteEchec(e))
    await synchroniser()
  }

  function basculerMission(mission: Mission) {
    if (!connexionOk()) return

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
        signaler(texteEchec(e))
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
    if (!connexionOk()) return
    try {
      const mission = await insererMission(nom, personnageId, recompenseCentimes)
      setMissions((actuelles) => [...actuelles, mission])
    } catch (e) {
      await rechargerApresErreur(e)
    }
  }

  function modifierMission(id: number, changements: ChangementsMission) {
    if (!connexionOk()) return
    setMissions((actuelles) =>
      actuelles.map((m) => (m.id === id ? { ...m, ...changements } : m)),
    )
    mettreAJourMission(id, changements).catch(rechargerApresErreur)
  }

  function supprimerMission(id: number) {
    if (!connexionOk()) return
    setMissions((actuelles) => actuelles.filter((m) => m.id !== id))
    setMissionsFaites((actuelles) => actuelles.filter((f) => f.missionId !== id))
    supprimerMissionEnBase(id).catch(rechargerApresErreur)
  }

  async function ajouterPersonnage(prenom: string, avatar: string) {
    if (!connexionOk()) return
    const couleur = COULEURS[personnages.length % COULEURS.length]
    try {
      const nouveau = await insererPersonnage(prenom, avatar, couleur)
      setPersonnages((actuels) => [...actuels, nouveau])
    } catch (e) {
      await rechargerApresErreur(e)
    }
  }

  function modifierPersonnage(id: number, changements: ChangementsPersonnage) {
    if (!connexionOk()) return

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
        <p className="vide">
          Impossible de charger les données. Vérifie la connexion internet, puis réessaie.
        </p>
        <p className="vide">({erreurChargement})</p>
        <button className="ajouter" onClick={() => window.location.reload()}>
          Réessayer
        </button>
      </main>
    )
  }

  if (parents === 'pin') {
    return (
      <CodePin
        mode="entrer"
        onValide={() => setParents('ouvert')}
        onRetour={() => setParents('non')}
      />
    )
  }

  if (parents === 'changer') {
    return (
      <CodePin
        mode="changer"
        onValide={() => setParents('ouvert')}
        onRetour={() => setParents('ouvert')}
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
        onChangerCode={() => setParents('changer')}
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
    <Notifications>
      <Authentification>
        <Application />
      </Authentification>
    </Notifications>
  )
}

export default App