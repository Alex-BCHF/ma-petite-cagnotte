export type Personnage = {
  id: number
  prenom: string
  avatar: string
  couleur: string
  soldeCentimes: number
  archive: boolean
}

export type ChangementsPersonnage = Partial<
  Pick<Personnage, 'prenom' | 'avatar' | 'archive'>
>

export type Mission = {
  id: number
  personnageId: number
  nom: string
  recompenseCentimes: number
}

export type ChangementsMission = Partial<Pick<Mission, 'nom' | 'recompenseCentimes'>>

export const personnages: Personnage[] = [
  { id: 1, prenom: 'Maman', avatar: '👩', couleur: '#ffd1dc', soldeCentimes: 245, archive: false },
  { id: 2, prenom: 'Papa', avatar: '👨', couleur: '#cde7ff', soldeCentimes: 130, archive: false },
  { id: 3, prenom: 'Lina', avatar: '👧', couleur: '#e5d4ff', soldeCentimes: 580, archive: false },
  { id: 4, prenom: 'Tom', avatar: '👦', couleur: '#c8f2d4', soldeCentimes: 75, archive: false },
]

export const missions: Mission[] = [
  { id: 1, personnageId: 1, nom: 'Faire un câlin à tout le monde', recompenseCentimes: 4 },
  { id: 2, personnageId: 1, nom: 'Préparer le petit-déjeuner', recompenseCentimes: 7 },
  { id: 3, personnageId: 2, nom: 'Sortir les poubelles', recompenseCentimes: 3 },
  { id: 4, personnageId: 2, nom: 'Ranger le salon', recompenseCentimes: 6 },
  { id: 5, personnageId: 3, nom: 'Faire son lit', recompenseCentimes: 5 },
  { id: 6, personnageId: 3, nom: 'Se brosser les dents', recompenseCentimes: 2 },
  { id: 7, personnageId: 3, nom: 'Mettre la table', recompenseCentimes: 8 },
  { id: 8, personnageId: 4, nom: 'Faire son lit', recompenseCentimes: 1 },
  { id: 9, personnageId: 4, nom: 'Ranger sa chambre', recompenseCentimes: 9 },
  { id: 10, personnageId: 4, nom: 'Préparer ses affaires pour demain', recompenseCentimes: 10 },
]

export function formatMontant(centimes: number): string {
  return (centimes / 100).toLocaleString('fr-FR', {
    style: 'currency',
    currency: 'EUR',
  })
}