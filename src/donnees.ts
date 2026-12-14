import { supabase } from './supabase'
import type {
  ChangementsMission,
  ChangementsPersonnage,
  Mission,
  Personnage,
} from './data'
import type { Mouvement } from './historique'

// Une mission cochée aujourd'hui, avec le gain réellement obtenu
export type MissionFaite = { missionId: number; gainCentimes: number }

export type Donnees = {
  personnages: Personnage[]
  missions: Mission[]
  missionsFaites: MissionFaite[]
  historique: Mouvement[]
  historiquePlusAncien: boolean
}

// Formes des lignes telles qu'elles sont dans la base
type LignePersonnage = {
  id: number
  prenom: string
  avatar: string
  couleur: string
  solde_centimes: number
  archive: boolean
}

type LigneMission = {
  id: number
  personnage_id: number
  nom: string
  recompense_centimes: number
}

type LigneMissionFaite = {
  mission_id: number
  gain_centimes: number
}

type LigneMouvement = {
  id: number
  personnage_id: number
  date_iso: string
  libelle: string
  montant_centimes: number
  type: 'gain' | 'annulation' | 'retrait'
}

function versPersonnage(l: LignePersonnage): Personnage {
  return {
    id: l.id,
    prenom: l.prenom,
    avatar: l.avatar,
    couleur: l.couleur,
    soldeCentimes: l.solde_centimes,
    archive: l.archive,
  }
}

function versMission(l: LigneMission): Mission {
  return {
    id: l.id,
    personnageId: l.personnage_id,
    nom: l.nom,
    recompenseCentimes: l.recompense_centimes,
  }
}

// Date du jour au format AAAA-MM-JJ, à l'heure de Paris
export function aujourdhui(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' })
}

// ---------- Lecture ----------

// Supabase ne renvoie jamais plus de 1000 lignes par demande : on lit par paquets.
const TAILLE_PAQUET = 1000

// Les mouvements les plus récents, au maximum `limite`
async function chargerMouvements(
  limite: number,
): Promise<{ lignes: LigneMouvement[]; plusAncien: boolean }> {
  // On demande une ligne de plus que la limite, pour savoir s'il en reste de plus anciennes
  const voulu = limite + 1
  const lignes: LigneMouvement[] = []

  for (let debut = 0; debut < voulu; debut += TAILLE_PAQUET) {
    const fin = Math.min(debut + TAILLE_PAQUET, voulu) - 1
    const { data, error } = await supabase
      .from('mouvements')
      .select('*')
      .order('id', { ascending: false })
      .range(debut, fin)
    if (error) throw new Error(error.message)

    const paquet = (data ?? []) as LigneMouvement[]
    lignes.push(...paquet)
    // Moins de lignes que demandé : il n'y a plus rien à lire
    if (paquet.length < fin - debut + 1) break
  }

  return { lignes: lignes.slice(0, limite), plusAncien: lignes.length > limite }
}

export async function chargerDonnees(nbMouvements: number): Promise<Donnees> {
  const [rPersonnages, rMissions, rFaites, mouvements] = await Promise.all([
    supabase.from('personnages').select('*').order('id'),
    supabase.from('missions').select('*').order('id'),
    supabase.from('missions_faites').select('*').eq('jour', aujourdhui()),
    chargerMouvements(nbMouvements),
  ])

  const erreur = rPersonnages.error ?? rMissions.error ?? rFaites.error
  if (erreur) throw new Error(erreur.message)

  const lignesPersonnages = (rPersonnages.data ?? []) as LignePersonnage[]
  const lignesMissions = (rMissions.data ?? []) as LigneMission[]
  const lignesFaites = (rFaites.data ?? []) as LigneMissionFaite[]

  return {
    personnages: lignesPersonnages.map(versPersonnage),
    missions: lignesMissions.map(versMission),
    missionsFaites: lignesFaites.map((l) => ({
      missionId: l.mission_id,
      gainCentimes: l.gain_centimes,
    })),
    historique: mouvements.lignes.map((l) => ({
      id: l.id,
      personnageId: l.personnage_id,
      dateIso: l.date_iso,
      libelle: l.libelle,
      montantCentimes: l.montant_centimes,
      type: l.type,
    })),
    historiquePlusAncien: mouvements.plusAncien,
  }
}

// ---------- Personnages ----------

export async function insererPersonnage(
  prenom: string,
  avatar: string,
  couleur: string,
): Promise<Personnage> {
  const { data, error } = await supabase
    .from('personnages')
    .insert({ prenom, avatar, couleur })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return versPersonnage(data as LignePersonnage)
}

export async function mettreAJourPersonnage(
  id: number,
  changements: ChangementsPersonnage,
): Promise<void> {
  const { error } = await supabase.from('personnages').update(changements).eq('id', id)
  if (error) throw new Error(error.message)
}

// ---------- Missions ----------

export async function insererMission(
  nom: string,
  personnageId: number,
  recompenseCentimes: number,
): Promise<Mission> {
  const { data, error } = await supabase
    .from('missions')
    .insert({
      nom,
      personnage_id: personnageId,
      recompense_centimes: recompenseCentimes,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return versMission(data as LigneMission)
}

export async function mettreAJourMission(
  id: number,
  changements: ChangementsMission,
): Promise<void> {
  const valeurs: { nom?: string; recompense_centimes?: number } = {}
  if (changements.nom !== undefined) valeurs.nom = changements.nom
  if (changements.recompenseCentimes !== undefined) {
    valeurs.recompense_centimes = changements.recompenseCentimes
  }

  const { error } = await supabase.from('missions').update(valeurs).eq('id', id)
  if (error) throw new Error(error.message)
}

export async function supprimerMissionEnBase(id: number): Promise<void> {
  const { error } = await supabase.from('missions').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

// ---------- Cochage ----------

export async function basculerMissionEnBase(missionId: number): Promise<void> {
  const { error } = await supabase.rpc('basculer_mission', {
    p_mission_id: missionId,
  })
  if (error) throw new Error(error.message)
}


// ---------- Code PIN des parents ----------

export type ResultatPin =
  | 'ok'
  | 'incorrect'
  | 'bloque'
  | 'non_defini'
  | 'ancien_requis'
  | 'format_invalide'
  | 'refuse'

export async function pinEstDefini(): Promise<boolean> {
  const { data, error } = await supabase.rpc('pin_est_defini')
  if (error) throw new Error(error.message)
  return data === true
}

export async function verifierPin(pin: string): Promise<ResultatPin> {
  const { data, error } = await supabase.rpc('verifier_pin', { p_pin: pin })
  if (error) throw new Error(error.message)
  return data as ResultatPin
}

export async function definirPin(
  nouveau: string,
  ancien: string | null,
): Promise<ResultatPin> {
  const { data, error } = await supabase.rpc('definir_pin', {
    p_nouveau: nouveau,
    p_ancien: ancien,
  })
  if (error) throw new Error(error.message)
  return data as ResultatPin
}

// ---------- Retrait de cagnotte ----------

export type ResultatRetrait =
  | 'ok'
  | 'solde_insuffisant'
  | 'montant_invalide'
  | 'motif_requis'
  | 'introuvable'
  | 'echec'

export async function retirerCagnotteEnBase(
  personnageId: number,
  montantCentimes: number,
  motif: string,
): Promise<ResultatRetrait> {
  const { data, error } = await supabase.rpc('retirer_cagnotte', {
    p_personnage_id: personnageId,
    p_montant: montantCentimes,
    p_motif: motif,
  })
  if (error) throw new Error(error.message)
  return data as ResultatRetrait
}

// ---------- Copie locale des dernières données ----------

const CLE_COPIE = 'cagnotte-derniere-copie'

type Copie = Donnees & { jour: string; enregistreLe: string }

export function sauvegarderCopie(donnees: Donnees): void {
  try {
    const copie: Copie = {
      ...donnees,
      jour: aujourdhui(),
      enregistreLe: new Date().toISOString(),
    }
    localStorage.setItem(CLE_COPIE, JSON.stringify(copie))
  } catch {
    // Stockage plein ou indisponible : ce n'est pas grave
  }
}

export function copieExiste(): boolean {
  try {
    return localStorage.getItem(CLE_COPIE) !== null
  } catch {
    return false
  }
}

export function lireCopie(): (Donnees & { enregistreLe: string }) | null {
  try {
    const brut = localStorage.getItem(CLE_COPIE)
    if (brut === null) return null
    const copie = JSON.parse(brut) as Copie
    return {
      personnages: copie.personnages,
      missions: copie.missions,
      // Les cochages d'un autre jour ne comptent plus aujourd'hui
      missionsFaites: copie.jour === aujourdhui() ? copie.missionsFaites : [],
      historique: copie.historique,
      historiquePlusAncien: copie.historiquePlusAncien ?? false,
      enregistreLe: copie.enregistreLe,
    }
  } catch {
    return null
  }
}

export function effacerCopie(): void {
  try {
    localStorage.removeItem(CLE_COPIE)
  } catch {
    // Rien à faire
  }
}