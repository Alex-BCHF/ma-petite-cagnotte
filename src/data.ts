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

// Couleurs pastel attribuées tour à tour aux nouveaux personnages
export const COULEURS: string[] = [
  '#ffd1dc',
  '#cde7ff',
  '#e5d4ff',
  '#c8f2d4',
  '#fff3b0',
  '#ffdfba',
  '#bdf0ee',
  '#f4c2c2',
]

// Emojis proposés pour les avatars (création et modification des personnages)
export const AVATARS: string[] = [
  '👩', '👨', '👧', '👦', '🧒', '🦸', '🦄', '🐱',
  '🐶', '🦊', '🐼', '🐸', '🦁', '🐯', '🐰', '🐻',
]

export function formatMontant(centimes: number): string {
  return (centimes / 100).toLocaleString('fr-FR', {
    style: 'currency',
    currency: 'EUR',
  })
}