import { useState, type FormEvent } from 'react'
import {
  formatMontant,
  type ChangementsPersonnage,
  type Mission,
  type Personnage,
} from './data'
import GestionPersonnages from './GestionPersonnages'
import './parents.css'
import './gestion.css'

type Props = {
  personnages: Personnage[]
  missions: Mission[]
  onAjouter: (nom: string, personnageId: number) => void
  onModifierPersonnage: (id: number, changements: ChangementsPersonnage) => void
  onSortir: () => void
}

function EspaceParents({
  personnages,
  missions,
  onAjouter,
  onModifierPersonnage,
  onSortir,
}: Props) {
  const actifs = personnages.filter((p) => !p.archive)
  const [nom, setNom] = useState('')
  const [personnageId, setPersonnageId] = useState(actifs[0].id)

  // Si le personnage choisi vient d'être archivé, on prend le premier actif
  const idChoisi = actifs.some((p) => p.id === personnageId)
    ? personnageId
    : actifs[0].id

  function valider(evenement: FormEvent) {
    evenement.preventDefault()
    const nomPropre = nom.trim()
    if (nomPropre === '') return
    onAjouter(nomPropre, idChoisi)
    setNom('')
  }

  return (
    <main>
      <button className="retour" onClick={onSortir}>
        ← Quitter
      </button>

      <h1>🔓 Espace parents</h1>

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

        <button className="ajouter" type="submit">
          ➕ Ajouter la mission
        </button>
      </form>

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
                  <li key={m.id}>
                    <span>{m.nom}</span>
                    <strong>{formatMontant(m.recompenseCentimes)}</strong>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </main>
  )
}

export default EspaceParents