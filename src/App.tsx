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
  effacerCopie,
  insererMission,
  insererPersonnage,
  lireCopie,
  mettreAJourMission,
  mettreAJourPersonnage,
  retirerCagnotteEnBase,
  sauvegarderCopie,
  supprimerMissionEnBase,
  type Donnees,
  type MissionFaite,
  type ResultatRetrait,
} from './donnees'
import { supabase } from './supabase'
import { useLectureSeule, useSignaler } from './notificationsContexte'
import { formatDate, jourParis, type Mouvement } from './historique'
import CodePin from './CodePin'
import Authentification from './Authentification'
import EspaceParents from './EspaceParents'
import Historique from './Historique'
import Notifications from './Notifications'
import './missions.css'
import './parents.css'
import './historique.css'
import './mobile.css'

// Historique : nombre de mouvements chargés au départ, et ajoutés à chaque clic
const MOUVEMENTS_AU_DEPART = 300
const MOUVEMENTS_PAR_CLIC = 300

function messageErreur(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}

const MESSAGE_CAGNOTTE_INSUFFISANTE =
  'Impossible de décocher : un retrait a déjà été fait, la cagnotte deviendrait négative.'

function Application() {
  const signaler = useSignaler()
  const definirLectureSeule = useLectureSeule()

  const [personnageId, setPersonnageId] = useState<number | null>(null)
  const [vue, setVue] = useState<'missions' | 'historique'>('missions')
  const [personnages, setPersonnages] = useState<Personnage[]>([])
  const [missions, setMissions] = useState<Mission[]>([])
  const [missionsFaites, setMissionsFaites] = useState<MissionFaite[]>([])
  const [historique, setHistorique] = useState<Mouvement[]>([])
  const [historiquePlusAncien, setHistoriquePlusAncien] = useState(false)
  const [chargementHistorique, setChargementHistorique] = useState(false)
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
  // État de l'espace parents, lu par la synchronisation en direct
  const parentsRef = useRef(parents)
  // Un changement est arrivé d'un autre appareil pendant l'espace parents
  const aRelire = useRef(false)
  const minuteurRelecture = useRef<number | undefined>(undefined)
  // Vrai quand on affiche la copie locale (base injoignable) : lecture seule
  const modeCopie = useRef(false)
  // Nombre de mouvements de l'historique à charger (augmente avec « Afficher les plus anciens »)
  const nbMouvements = useRef(MOUVEMENTS_AU_DEPART)

  // Données fraîchement lues dans la base
  function appliquerDonnees(donnees: Donnees) {
    setPersonnages(donnees.personnages)
    setMissions(donnees.missions)
    setMissionsFaites(donnees.missionsFaites)
    setHistorique(donnees.historique)
    setHistoriquePlusAncien(donnees.historiquePlusAncien)
    jourCharge.current = aujourdhui()
    heureCharge.current = Date.now()
    sauvegarderCopie(donnees)
    // On a bien lu la base : on quitte le mode lecture seule
    modeCopie.current = false
    definirLectureSeule(false)
  }

  // Dernières données connues (base injoignable) : lecture seule
  function afficherCopie(copie: Donnees) {
    setPersonnages(copie.personnages)
    setMissions(copie.missions)
    setMissionsFaites(copie.missionsFaites)
    setHistorique(copie.historique)
    setHistoriquePlusAncien(copie.historiquePlusAncien)
    modeCopie.current = true
    definirLectureSeule(true)
  }

  // Remet l'affichage d'après la base
  async function synchroniser() {
    try {
      appliquerDonnees(await chargerDonnees(nbMouvements.current))
    } catch {
      // Si même le rechargement échoue, on garde l'affichage actuel
    }
  }

  // Au démarrage : on lit les données dans Supabase
  useEffect(() => {
    let actif = true

    chargerDonnees(nbMouvements.current)
      .then((donnees) => {
        if (!actif) return
        appliquerDonnees(donnees)
        setChargement(false)
      })
      .catch((e: Error) => {
        if (!actif) return
        const copie = lireCopie()
        if (copie) {
          afficherCopie(copie)
          signaler(
            `Connexion impossible : dernières données connues (${formatDate(copie.enregistreLe)}).`,
          )
        } else {
          setErreurChargement(e.message)
        }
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

    // Des changements d'un autre appareil sont arrivés pendant l'espace parents
    if (aRelire.current) {
      aRelire.current = false
      void synchroniser()
    }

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
      // Si on affiche la copie locale, on retente régulièrement de joindre la base
      if (modeCopie.current && navigator.onLine) {
        void synchroniser()
        return
      }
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

  // On garde en mémoire l'état de l'espace parents pour la synchronisation en direct
  useEffect(() => {
    parentsRef.current = parents
  }, [parents])

  // Synchronisation en direct : quand un autre appareil modifie quelque chose, on relit la base
  useEffect(() => {
    function planifierRelecture() {
      window.clearTimeout(minuteurRelecture.current)
      minuteurRelecture.current = window.setTimeout(() => {
        if (parentsRef.current !== 'non') {
          // On ne touche à rien pendant l'espace parents : on relira en en sortant
          aRelire.current = true
          return
        }
        if (cochagesEnCours.current > 0) return
        void synchroniser()
      }, 500)
    }

    const canal = supabase.channel('changements-famille')
    for (const table of ['personnages', 'missions', 'missions_faites', 'mouvements']) {
      canal.on(
        'postgres_changes',
        { event: '*' as const, schema: 'public', table },
        planifierRelecture,
      )
    }
    canal.subscribe()

    return () => {
      window.clearTimeout(minuteurRelecture.current)
      void supabase.removeChannel(canal)
    }
  }, [])

  // Retour d'internet : si on affichait la copie locale, on tente de relire la base
  useEffect(() => {
    function retourEnLigne() {
      if (!modeCopie.current) return
      window.setTimeout(() => {
        if (modeCopie.current) void synchroniser()
      }, 1500)
    }

    window.addEventListener('online', retourEnLigne)
    return () => window.removeEventListener('online', retourEnLigne)
  }, [])

  function texteEchec(e: unknown): string {
    return `Le changement n'a pas pu être enregistré (${messageErreur(e)}).`
  }

  // Vérifie la connexion avant une action qui écrit dans la base
  function connexionOk(): boolean {
    if (modeCopie.current) {
      signaler(
        "Les données affichées sont les dernières connues : ce changement n'a pas été fait.",
      )
      return false
    }
    if (navigator.onLine) return true
    signaler("Pas de connexion internet : ce changement n'a pas été fait.")
    return false
  }

  // Si un enregistrement échoue : on prévient, puis on remet l'affichage d'après la base
  async function rechargerApresErreur(e: unknown) {
    signaler(texteEchec(e))
    await synchroniser()
  }

  // Bouton « Afficher les plus anciens » de l'historique
  async function afficherPlusAncien() {
    if (modeCopie.current || !navigator.onLine) {
      signaler("Pas de connexion : impossible d'afficher plus d'historique.")
      return
    }

    const avant = nbMouvements.current
    nbMouvements.current = avant + MOUVEMENTS_PAR_CLIC
    setChargementHistorique(true)
    try {
      appliquerDonnees(await chargerDonnees(nbMouvements.current))
    } catch (e) {
      nbMouvements.current = avant
      signaler(`Impossible de charger l'historique plus ancien (${messageErreur(e)}).`)
    } finally {
      setChargementHistorique(false)
    }
  }

  function basculerMission(mission: Mission) {
    if (!connexionOk()) return

    const faite = missionsFaites.find((f) => f.missionId === mission.id)
    const dateIso = new Date().toISOString()

    // Si on décoche, on retire exactement ce qui avait été gagné à l'époque
    const montant = faite ? -faite.gainCentimes : mission.recompenseCentimes

    // Décocher ne doit pas rendre la cagnotte négative (par exemple après un retrait)
    if (faite) {
      const proprietaire = personnages.find((p) => p.id === mission.personnageId)
      if (proprietaire && proprietaire.soldeCentimes + montant < 0) {
        signaler(MESSAGE_CAGNOTTE_INSUFFISANTE)
        return
      }
    }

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
          type: montant < 0 ? 'annulation' : 'gain',
        },
      ]
    })

    // 2. La base enregistre (cochage + cagnotte + historique d'un seul bloc)
    cochagesEnCours.current += 1
    basculerMissionEnBase(mission.id)
      .catch((e: unknown) => {
        if (messageErreur(e).includes('cagnotte_insuffisante')) {
          signaler(MESSAGE_CAGNOTTE_INSUFFISANTE)
        } else {
          signaler(texteEchec(e))
        }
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

  async function retirerCagnotte(
    personnageId: number,
    montantCentimes: number,
    motif: string,
  ): Promise<ResultatRetrait> {
    if (!connexionOk()) return 'echec'
    try {
      const resultat = await retirerCagnotteEnBase(personnageId, montantCentimes, motif)
      await synchroniser()
      return resultat
    } catch (e) {
      signaler(texteEchec(e))
      return 'echec'
    }
  }

  async function deconnecter() {
    // « local » : seul cet appareil est déconnecté, pas les autres
    await supabase.auth.signOut({ scope: 'local' })
    effacerCopie()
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
        onRetirerCagnotte={retirerCagnotte}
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

    // Quand il reste des mouvements plus anciens, le jour le plus ancien chargé peut être incomplet
    let jourIncomplet: string | null = null
    if (historiquePlusAncien && historique.length > 0) {
      const plusAncien = Math.min(...historique.map((m) => new Date(m.dateIso).getTime()))
      jourIncomplet = jourParis(new Date(plusAncien))
    }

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
          <Historique
            mouvements={sesMouvements}
            plusAncien={historiquePlusAncien}
            jourIncomplet={jourIncomplet}
            chargement={chargementHistorique}
            onVoirPlusAncien={afficherPlusAncien}
          />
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