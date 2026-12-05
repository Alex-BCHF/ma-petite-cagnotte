import { useState, type FormEvent } from 'react'
import { formatMontant, type Personnage } from './data'
import type { ResultatRetrait } from './donnees'

type Props = {
  personnages: Personnage[]
  onRetirer: (
    personnageId: number,
    montantCentimes: number,
    motif: string,
  ) => Promise<ResultatRetrait>
}

// « 3,50 », « 3.5 » ou « 3 » deviennent des centimes ; null si ce n'est pas un montant valide
function versCentimes(texte: string): number | null {
  const propre = texte.replace(/\s/g, '').replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(propre)) return null
  return Math.round(parseFloat(propre) * 100)
}

function texteResultat(resultat: ResultatRetrait): string {
  if (resultat === 'solde_insuffisant') return "La cagnotte ne contient pas assez d'argent."
  if (resultat === 'montant_invalide') return 'Le montant est invalide.'
  if (resultat === 'motif_requis') {
    return "Indique ce que c'est (par exemple : Acheté un jouet)."
  }
  if (resultat === 'introuvable') return 'Ce personnage est introuvable.'
  return ''
}

function RetraitCagnotte({ personnages, onRetirer }: Props) {
  const [personnageId, setPersonnageId] = useState(personnages[0]?.id ?? 0)
  const [montant, setMontant] = useState('')
  const [motif, setMotif] = useState('')
  const [etape, setEtape] = useState<'saisie' | 'confirmation'>('saisie')
  const [message, setMessage] = useState('')
  const [succes, setSucces] = useState('')
  const [occupe, setOccupe] = useState(false)

  const personnage = personnages.find((p) => p.id === personnageId) ?? personnages[0]
  if (!personnage) return null

  const centimes = versCentimes(montant)

  function verifier(evenement: FormEvent) {
    evenement.preventDefault()
    setSucces('')

    if (centimes === null || centimes < 1) {
      setMessage('Entre un montant, par exemple 3,50')
      return
    }
    if (centimes > personnage.soldeCentimes) {
      setMessage(
        `Le montant dépasse la cagnotte de ${personnage.prenom} (${formatMontant(personnage.soldeCentimes)}).`,
      )
      return
    }
    if (motif.trim() === '') {
      setMessage("Indique ce que c'est (par exemple : Acheté un jouet)")
      return
    }

    setMessage('')
    setEtape('confirmation')
  }

  async function confirmer() {
    if (centimes === null) return

    setOccupe(true)
    const resultat = await onRetirer(personnage.id, centimes, motif.trim())
    setOccupe(false)

    if (resultat === 'ok') {
      setSucces(`✅ ${formatMontant(centimes)} retiré de la cagnotte de ${personnage.prenom}.`)
      setMontant('')
      setMotif('')
      setMessage('')
    } else {
      setMessage(texteResultat(resultat))
    }
    setEtape('saisie')
  }

  if (etape === 'confirmation' && centimes !== null) {
    return (
      <section className="formulaire">
        <h2>Retirer de la cagnotte</h2>
        <p>
          Retirer <strong>{formatMontant(centimes)}</strong> de la cagnotte de{' '}
          <strong>
            {personnage.avatar} {personnage.prenom}
          </strong>{' '}
          pour « {motif.trim()} » ?
        </p>
        <p className="ligne-info">
          Ce retrait restera dans l'historique et ne pourra pas être effacé.
        </p>
        <div className="ligne-actions">
          <button
            type="button"
            className="bouton-secondaire"
            disabled={occupe}
            onClick={() => setEtape('saisie')}
          >
            Annuler
          </button>
          <button
            type="button"
            className="bouton-danger"
            disabled={occupe}
            onClick={confirmer}
          >
            {occupe ? 'Retrait…' : 'Oui, retirer'}
          </button>
        </div>
      </section>
    )
  }

  return (
    <form className="formulaire" onSubmit={verifier}>
      <h2>Retirer de la cagnotte</h2>

      <label htmlFor="retrait-qui">Pour qui ?</label>
      <select
        id="retrait-qui"
        className="champ"
        value={personnage.id}
        onChange={(e) => {
          setPersonnageId(Number(e.target.value))
          setMessage('')
        }}
      >
        {personnages.map((p) => (
          <option key={p.id} value={p.id}>
            {p.avatar} {p.prenom}
          </option>
        ))}
      </select>
      <p className="ligne-info">
        Cagnotte actuelle : <strong>{formatMontant(personnage.soldeCentimes)}</strong>
      </p>

      <label htmlFor="retrait-montant">Montant à retirer (en euros)</label>
      <input
        id="retrait-montant"
        className="champ"
        type="text"
        inputMode="decimal"
        placeholder="Ex : 3,50"
        value={montant}
        onChange={(e) => {
          setMontant(e.target.value)
          setMessage('')
        }}
      />

      <label htmlFor="retrait-motif">Pour quoi ?</label>
      <input
        id="retrait-motif"
        className="champ"
        type="text"
        maxLength={100}
        placeholder="Ex : Acheté un jouet"
        value={motif}
        onChange={(e) => {
          setMotif(e.target.value)
          setMessage('')
        }}
      />

      <p className="message-erreur">{message}</p>
      {succes !== '' && <p className="succes">{succes}</p>}

      <button className="ajouter" type="submit">
        💸 Retirer de la cagnotte
      </button>
    </form>
  )
}

export default RetraitCagnotte