import { useState } from 'react'
import './parents.css'

const CODE_DE_TEST = '1234'
const CHIFFRES = ['1', '2', '3', '4', '5', '6', '7', '8', '9']

type Props = {
  onValide: () => void
  onRetour: () => void
}

function CodePin({ onValide, onRetour }: Props) {
  const [saisie, setSaisie] = useState('')
  const [erreur, setErreur] = useState(false)

  function ajouterChiffre(chiffre: string) {
    const nouvelle = saisie + chiffre
    setErreur(false)

    if (nouvelle.length < 4) {
      setSaisie(nouvelle)
    } else if (nouvelle === CODE_DE_TEST) {
      onValide()
    } else {
      setSaisie('')
      setErreur(true)
    }
  }

  function effacer() {
    setSaisie(saisie.slice(0, -1))
    setErreur(false)
  }

  return (
    <main className="pin">
      <button className="retour" onClick={onRetour}>
        ← Retour
      </button>

      <h1>🔒 Espace parents</h1>
      <p className="sous-titre">Entre le code à 4 chiffres</p>

      <div className={erreur ? 'points erreur' : 'points'}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={i < saisie.length ? 'point plein' : 'point'} />
        ))}
      </div>
      <p className="message-erreur">{erreur ? 'Code incorrect, essaie encore' : ''}</p>

      <div className="clavier">
        {CHIFFRES.map((c) => (
          <button key={c} className="touche" onClick={() => ajouterChiffre(c)}>
            {c}
          </button>
        ))}
        <button className="touche discrete" onClick={effacer}>
          ⌫
        </button>
        <button className="touche" onClick={() => ajouterChiffre('0')}>
          0
        </button>
      </div>
    </main>
  )
}

export default CodePin