import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ContexteNotifications } from './notificationsContexte'
import './notifications.css'

type Props = {
  children: ReactNode
}

function Notifications({ children }: Props) {
  const [message, setMessage] = useState('')
  const [enLigne, setEnLigne] = useState(navigator.onLine)
  const minuteur = useRef<number | undefined>(undefined)

  const signaler = useCallback((texte: string) => {
    setMessage(texte)
    window.clearTimeout(minuteur.current)
    minuteur.current = window.setTimeout(() => setMessage(''), 8000)
  }, [])

  // On suit la connexion internet de l'appareil
  useEffect(() => {
    function retourEnLigne() {
      setEnLigne(true)
    }
    function passeHorsLigne() {
      setEnLigne(false)
    }

    window.addEventListener('online', retourEnLigne)
    window.addEventListener('offline', passeHorsLigne)
    return () => {
      window.removeEventListener('online', retourEnLigne)
      window.removeEventListener('offline', passeHorsLigne)
    }
  }, [])

  function fermer() {
    window.clearTimeout(minuteur.current)
    setMessage('')
  }

  return (
    <ContexteNotifications.Provider value={signaler}>
      <div className="bandeaux">
        {!enLigne && (
          <div className="bandeau bandeau-hors-ligne" role="status">
            📡 Pas de connexion internet : les changements ne seront pas enregistrés.
          </div>
        )}
        {message !== '' && (
          <div className="bandeau bandeau-erreur" role="alert">
            <span>{message}</span>
            <button
              type="button"
              className="bandeau-fermer"
              aria-label="Fermer le message"
              onClick={fermer}
            >
              ✕
            </button>
          </div>
        )}
      </div>
      {children}
    </ContexteNotifications.Provider>
  )
}

export default Notifications