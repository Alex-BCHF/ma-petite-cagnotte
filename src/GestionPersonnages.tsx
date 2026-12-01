import type { ChangementsPersonnage, Personnage } from './data'
import './gestion.css'
import './personnages.css'

const AVATARS = [
  '👩', '👨', '👧', '👦', '🧒', '🦸', '🦄', '🐱',
  '🐶', '🦊', '🐼', '🐸', '🦁', '🐯', '🐰', '🐻',
]

type Props = {
  personnages: Personnage[]
  onModifier: (id: number, changements: ChangementsPersonnage) => void
}

function GestionPersonnages({ personnages, onModifier }: Props) {
  const actifs = personnages.filter((p) => !p.archive)
  const archives = personnages.filter((p) => p.archive)

  return (
    <section>
      <h2>Les personnages</h2>

      {actifs.map((p) => (
        <div key={p.id} className="perso" style={{ backgroundColor: p.couleur }}>
          <label htmlFor={`prenom-${p.id}`}>Prénom</label>
          <input
            id={`prenom-${p.id}`}
            className="champ"
            type="text"
            maxLength={12}
            value={p.prenom}
            onChange={(e) => onModifier(p.id, { prenom: e.target.value })}
          />

          <p className="legende">Avatar</p>
          <div className="avatars">
            {AVATARS.map((a) => (
              <button
                key={a}
                type="button"
                className={a === p.avatar ? 'choix-avatar choisi' : 'choix-avatar'}
                onClick={() => onModifier(p.id, { avatar: a })}
              >
                {a}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="archiver"
            disabled={actifs.length === 1}
            onClick={() => onModifier(p.id, { archive: true })}
          >
            📦 Archiver {p.prenom}
          </button>
        </div>
      ))}

      {actifs.length === 1 && (
        <p className="vide">Au moins un personnage doit rester actif.</p>
      )}

      {archives.length > 0 && (
        <>
          <h2>Personnages archivés</h2>
          {archives.map((p) => (
            <div key={p.id} className="perso archive">
              <span>
                {p.avatar} {p.prenom}
              </span>
              <button
                type="button"
                className="reactiver"
                onClick={() => onModifier(p.id, { archive: false })}
              >
                ↩️ Réactiver
              </button>
            </div>
          ))}
          <p className="vide">Leur cagnotte et leur historique sont conservés.</p>
        </>
      )}
    </section>
  )
}

export default GestionPersonnages