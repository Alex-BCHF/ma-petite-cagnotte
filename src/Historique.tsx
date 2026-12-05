import { formatMontant } from './data'
import { formatHeure, jourParis, libelleJour, type Mouvement } from './historique'

type Props = {
  mouvements: Mouvement[]
}

type Groupe = {
  jour: string
  mouvements: Mouvement[]
  totalCentimes: number
}

// Montant avec son signe : +0,05 € ou −0,05 €
function formatSigne(centimes: number): string {
  const signe = centimes > 0 ? '+' : centimes < 0 ? '−' : ''
  return `${signe}${formatMontant(Math.abs(centimes))}`
}
// Texte placé devant le libellé selon le type de mouvement
function prefixe(m: Mouvement): string {
  if (m.type === 'annulation') return 'Annulé : '
  if (m.type === 'retrait') return 'Retrait : '
  return ''
}

function Historique({ mouvements }: Props) {
  if (mouvements.length === 0) {
    return <p className="journal-vide">Pas encore d'historique</p>
  }

  const aujourdhui = jourParis(new Date())

  // Du plus récent au plus ancien
  const tries = [...mouvements].sort(
    (a, b) =>
      new Date(b.dateIso).getTime() - new Date(a.dateIso).getTime() || b.id - a.id,
  )

  // Regroupement par jour (les mouvements d'un même jour se suivent déjà)
  const groupes: Groupe[] = []
  for (const m of tries) {
    const jour = jourParis(new Date(m.dateIso))
    const dernier = groupes[groupes.length - 1]
    if (dernier && dernier.jour === jour) {
      dernier.mouvements.push(m)
      dernier.totalCentimes += m.montantCentimes
    } else {
      groupes.push({ jour, mouvements: [m], totalCentimes: m.montantCentimes })
    }
  }

  return (
    <div>
      {groupes.map((g) => (
        <section key={g.jour} className="jour">
          <h3 className="jour-titre">
            <span>{libelleJour(g.jour, aujourdhui)}</span>
            <span className={g.totalCentimes < 0 ? 'jour-total negatif' : 'jour-total'}>
              {formatSigne(g.totalCentimes)}
            </span>
          </h3>

          <ul className="journal">
            {g.mouvements.map((m) => (
              <li key={m.id} className={m.montantCentimes < 0 ? 'ligne annule' : 'ligne'}>
                <div>
                  <span className="ligne-nom">
                    {prefixe(m)}
                    {m.libelle}
                  </span>
                  <span className="ligne-date">{formatHeure(m.dateIso)}</span>
                </div>
                <strong className="ligne-montant">{formatSigne(m.montantCentimes)}</strong>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

export default Historique