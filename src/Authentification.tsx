import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { copieExiste } from './donnees'
import './gestion.css'

type Props = {
  children: ReactNode
}

function Authentification({ children }: Props) {
  const [session, setSession] = useState<Session | null>(null)
  const [chargement, setChargement] = useState(true)
  const [enLigne, setEnLigne] = useState(navigator.onLine)
  const [verification, setVerification] = useState(false)
  const [email, setEmail] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)

  useEffect(() => {
    // Au démarrage : y a-t-il déjà une connexion enregistrée sur cet appareil ?
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setSession(null))
      .finally(() => setChargement(false))

    // Ensuite : on suit les connexions et déconnexions
    const { data } = supabase.auth.onAuthStateChange((_evenement, nouvelleSession) => {
      setSession(nouvelleSession)
    })

    return () => data.subscription.unsubscribe()
  }, [])

  // Suivi de la connexion internet
  useEffect(() => {
    function retourEnLigne() {
      setEnLigne(true)
      // Au retour d'internet, on relit la session (elle a pu être renouvelée)
      setVerification(true)
      supabase.auth
        .getSession()
        .then(({ data }) => setSession(data.session))
        .catch(() => {})
        .finally(() => setVerification(false))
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

  async function seConnecter(evenement: FormEvent) {
    evenement.preventDefault()
    setErreur('')
    setEnvoi(true)

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: motDePasse,
    })

    setEnvoi(false)
    if (error) {
      setErreur("Connexion impossible : vérifie l'adresse e-mail et le mot de passe.")
      return
    }
    setMotDePasse('')
  }

  // Sans internet, un appareil déjà connu (qui a une copie des données) peut entrer
  const accesHorsLigne = session === null && (!enLigne || verification) && copieExiste()

  if (chargement) {
    return (
      <main>
        <p className="vide">Chargement…</p>
      </main>
    )
  }

  if (session === null && !accesHorsLigne) {
    return (
      <main>
        <h1>🐷 Ma petite cagnotte</h1>

        <form className="formulaire" onSubmit={seConnecter}>
          <h2>Connexion famille</h2>

          <label htmlFor="email">Adresse e-mail</label>
          <input
            id="email"
            className="champ"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <label htmlFor="mot-de-passe">Mot de passe</label>
          <input
            id="mot-de-passe"
            className="champ"
            type="password"
            autoComplete="current-password"
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
          />

          {erreur !== '' && <p className="vide">{erreur}</p>}

          <button className="ajouter" type="submit" disabled={envoi}>
            {envoi ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>
      </main>
    )
  }

  return <>{children}</>
}

export default Authentification