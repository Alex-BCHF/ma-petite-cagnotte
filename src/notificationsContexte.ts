import { createContext, useContext } from 'react'

export type FonctionsNotifications = {
  signaler: (message: string) => void
  definirLectureSeule: (actif: boolean) => void
}

export const ContexteNotifications = createContext<FonctionsNotifications>({
  signaler: () => {},
  definirLectureSeule: () => {},
})

// Affiche un message dans le bandeau rouge
export function useSignaler(): (message: string) => void {
  return useContext(ContexteNotifications).signaler
}

// Active ou désactive le bandeau « dernières données connues »
export function useLectureSeule(): (actif: boolean) => void {
  return useContext(ContexteNotifications).definirLectureSeule
}