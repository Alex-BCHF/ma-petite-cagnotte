import { useState, type FormEvent } from 'react'
import { AVATARS } from './data'
import './personnages.css'

type Props = {
  onAjouter: (prenom: string, avatar: string) => void
}

function AjoutPersonnage({ onAjouter }: Props) {
  const [prenom, setPrenom] = useState('')
  const [avatar, setAvatar] = useState(AVATARS[0])

  function valider(evenement: FormEvent) {
    evenement.preventDefault()
    const prenomPropre = prenom.trim()
    if (prenomPropre === '') return
    onAjouter(prenomPropre, avatar)
    setPrenom('')
    setAvatar(AVATARS[0])
  }

  return (
    <form className="formulaire" onSubmit={valider}>
      <h2>Nouveau personnage</h2>

      <label htmlFor="prenom-nouveau">Prénom</label>
      <input
        id="prenom-nouveau"
        className="champ"
        type="text"
        maxLength={12}
        placeholder="Ex : Lina"
        value={prenom}
        onChange={(e) => setPrenom(e.target.value)}
      />

      <p className="legende">Avatar</p>
      <div className="avatars">
        {AVATARS.map((a) => (
          <button
            key={a}
            type="button"
            className={a === avatar ? 'choix-avatar choisi' : 'choix-avatar'}
            onClick={() => setAvatar(a)}
          >
            {a}
          </button>
        ))}
      </div>

      <button className="ajouter" type="submit">
        ➕ Ajouter le personnage
      </button>
    </form>
  )
}

export default AjoutPersonnage