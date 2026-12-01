export type Mouvement = {
  id: number
  personnageId: number
  dateIso: string
  libelle: string
  montantCentimes: number
}

export function formatDate(dateIso: string): string {
  return new Date(dateIso).toLocaleString('fr-FR', {
    timeZone: 'Europe/Paris',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  })
}