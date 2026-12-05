export type Mouvement = {
  id: number
  personnageId: number
  dateIso: string
  libelle: string
  montantCentimes: number
  type: 'gain' | 'annulation' | 'retrait'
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

// Heure seule, par exemple « 08:15 »
export function formatHeure(dateIso: string): string {
  return new Date(dateIso).toLocaleTimeString('fr-FR', {
    timeZone: 'Europe/Paris',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// Jour d'une date, à l'heure de Paris, au format AAAA-MM-JJ
export function jourParis(date: Date): string {
  return date.toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' })
}

// La veille d'un jour AAAA-MM-JJ
function jourPrecedent(jour: string): string {
  const date = new Date(`${jour}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() - 1)
  return date.toISOString().slice(0, 10)
}

// Titre d'un groupe : « Aujourd'hui », « Hier », ou « Mercredi 2 décembre »
export function libelleJour(jour: string, aujourdhui: string): string {
  if (jour === aujourdhui) return "Aujourd'hui"
  if (jour === jourPrecedent(aujourdhui)) return 'Hier'

  const autreAnnee = jour.slice(0, 4) !== aujourdhui.slice(0, 4)
  const texte = new Date(`${jour}T12:00:00Z`).toLocaleDateString('fr-FR', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(autreAnnee ? { year: 'numeric' as const } : {}),
  })
  return texte.charAt(0).toUpperCase() + texte.slice(1)
}