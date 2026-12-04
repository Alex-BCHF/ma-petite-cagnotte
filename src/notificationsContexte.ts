import { createContext, useContext } from 'react'

export type Signaler = (message: string) => void

export const ContexteNotifications = createContext<Signaler>(() => {})

// Donne à n'importe quel écran la fonction qui affiche un message dans le bandeau
export function useSignaler(): Signaler {
  return useContext(ContexteNotifications)
}