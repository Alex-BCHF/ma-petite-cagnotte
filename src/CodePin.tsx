import { useEffect, useState } from 'react'
import { definirPin, pinEstDefini, verifierPin, type ResultatPin } from './donnees'
import './parents.css'

const CHIFFRES = ['1', '2', '3', '4', '5', '6', '7', '8', '9']
const LONGUEUR = 4

type Etape = 'chargement' | 'actuel' | 'nouveau' | 'confirmation'

type Props = {
  // 'entrer' : on veut accéder à l'espace parents (ou créer le code la toute première fois)
  // 'changer' : on veut remplacer le code existant
  mode: 'entrer' | 'changer'
  onValide: () => void
  onRetour: () => void
}

function texteDeResultat(resultat: ResultatPin): string {
  if (resultat === 'bloque') return "Trop d'essais. Réessaie dans 5 minutes."
  if (resultat === 'incorrect') return 'Code incorrect, essaie encore'
  return 'Une erreur est survenue, réessaie.'
}

function CodePin({ mode, onValide, onRetour }: Props) {
  const [etape, setEtape] = useState<Etape>(mode === 'changer' ? 'actuel' : 'chargement')
  const [saisie, setSaisie] = useState('')
  const [ancien, setAncien] = useState('')
  const [nouveau, setNouveau] = useState('')
  const [message, setMessage] = useState('')
  const [occupe, setOccupe] = useState(false)
  const [chargementEchoue, setChargementEchoue] = useState(false)

  // En mode « entrer » : un code existe-t-il déjà ? Sinon, on propose d'en créer un.
  useEffect(() => {
    if (mode !== 'entrer') return
    let actif = true

    pinEstDefini()
      .then((defini) => {
        if (actif) setEtape(defini ? 'actuel' : 'nouveau')
      })
      .catch(() => {
        if (actif) setChargementEchoue(true)
      })

    return () => {
      actif = false
    }
  }, [mode])

  function echec(texte: string) {
    setSaisie('')
    setMessage(texte)
  }

  // Appelée dès que les 4 chiffres sont saisis
  async function traiterCode(code: string) {
    setOccupe(true)
    try {
      if (etape === 'actuel') {
        const resultat = await verifierPin(code)
        if (resultat === 'ok') {
          if (mode === 'changer') {
            setAncien(code)
            setSaisie('')
            setEtape('nouveau')
          } else {
            onValide()
          }
        } else if (resultat === 'non_defini') {
          setSaisie('')
          setEtape('nouveau')
        } else {
          echec(texteDeResultat(resultat))
        }
      } else if (etape === 'nouveau') {
        setNouveau(code)
        setSaisie('')
        setEtape('confirmation')
      } else if (etape === 'confirmation') {
        if (code !== nouveau) {
          setNouveau('')
          setEtape('nouveau')
          echec('Les deux codes sont différents, recommence')
          return
        }
        const resultat = await definirPin(code, mode === 'changer' ? ancien : null)
        if (resultat === 'ok') {
          onValide()
        } else {
          echec(texteDeResultat(resultat))
        }
      }
    } catch {
      echec('Connexion impossible, réessaie.')
    } finally {
      setOccupe(false)
    }
  }

  function ajouterChiffre(chiffre: string) {
    if (occupe) return
    const nouvelle = saisie + chiffre
    setMessage('')
    setSaisie(nouvelle)
    if (nouvelle.length === LONGUEUR) {
      void traiterCode(nouvelle)
    }
  }

  function effacer() {
    if (occupe) return
    setSaisie(saisie.slice(0, -1))
    setMessage('')
  }

  const titre = mode === 'changer' ? '🔑 Changer le code' : '🔒 Espace parents'

  if (etape === 'chargement') {
    return (
      <main className="pin">
        <button className="retour" onClick={onRetour}>
          ← Retour
        </button>
        <h1>{titre}</h1>
        <p className="sous-titre">
          {chargementEchoue
            ? 'Impossible de joindre la base. Retourne en arrière et réessaie.'
            : 'Chargement…'}
        </p>
      </main>
    )
  }

  let consigne = ''
  if (etape === 'actuel') {
    consigne =
      mode === 'changer'
        ? 'Entre ton code actuel'
        : `Entre le code à ${LONGUEUR} chiffres`
  } else if (etape === 'nouveau') {
    consigne =
      mode === 'changer'
        ? 'Choisis ton nouveau code'
        : `Choisis ton code à ${LONGUEUR} chiffres`
  } else {
    consigne = 'Entre-le une seconde fois pour confirmer'
  }

  return (
    <main className="pin">
      <button className="retour" onClick={onRetour}>
        ← Retour
      </button>

      <h1>{titre}</h1>
      <p className="sous-titre">{consigne}</p>

      <div className={message !== '' ? 'points erreur' : 'points'}>
        {Array.from({ length: LONGUEUR }, (_, i) => (
          <span key={i} className={i < saisie.length ? 'point plein' : 'point'} />
        ))}
      </div>
      <p className="message-erreur">{message}</p>

      <div className="clavier">
        {CHIFFRES.map((c) => (
          <button
            key={c}
            className="touche"
            disabled={occupe}
            onClick={() => ajouterChiffre(c)}
          >
            {c}
          </button>
        ))}
        <button className="touche discrete" disabled={occupe} onClick={effacer}>
          ⌫
        </button>
        <button className="touche" disabled={occupe} onClick={() => ajouterChiffre('0')}>
          0
        </button>
      </div>
    </main>
  )
}

export default CodePin