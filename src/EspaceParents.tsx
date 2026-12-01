import './parents.css'

type Props = {
  onSortir: () => void
}

function EspaceParents({ onSortir }: Props) {
  return (
    <main>
      <button className="retour" onClick={onSortir}>
        ← Quitter
      </button>

      <h1>🔓 Espace parents</h1>
      <p className="sous-titre">
        Le code est bon ! Ici, on gérera bientôt les missions et les personnages.
      </p>
    </main>
  )
}

export default EspaceParents