import { useEffect, useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { FormError } from '../../components/FormError'
import { authApi } from './api'
import { useAuth } from './AuthContext'

interface GoogleId {
  initialize: (options: { client_id: string; callback: (response: { credential: string }) => void; ux_mode?: 'popup' }) => void
  renderButton: (element: HTMLElement, options: Record<string, unknown>) => void
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } }
  }
}

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
let scriptPromise: Promise<void> | null = null

function loadGoogleScript() {
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      scriptPromise = null
      reject(new Error('Google indisponible'))
    }
    document.head.append(script)
  })
  return scriptPromise
}

/**
 * "Continuer avec Google" (Google Identity Services). Hidden when VITE_GOOGLE_CLIENT_ID
 * is not set. A known account is signed in; a new one finishes on /inscription/google.
 */
export function GoogleSignIn() {
  const container = useRef<HTMLDivElement>(null)
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [unavailable, setUnavailable] = useState(false)
  const google = useMutation({
    mutationFn: authApi.google,
    onSuccess: (result) => {
      if ('needs_signup' in result) {
        navigate('/inscription/google', { state: { signupToken: result.signup_token, profile: result.profile } })
        return
      }
      signIn(result)
      navigate(result.user.role === 'butcher' ? '/boucher' : '/', { replace: true })
    },
  })
  const { mutate } = google

  useEffect(() => {
    if (!CLIENT_ID) return
    let cancelled = false
    loadGoogleScript()
      .then(() => {
        if (cancelled || !container.current || !window.google) return
        window.google.accounts.id.initialize({ client_id: CLIENT_ID, callback: ({ credential }) => mutate(credential), ux_mode: 'popup' })
        window.google.accounts.id.renderButton(container.current, {
          theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', locale: 'fr',
          width: Math.min(container.current.offsetWidth || 320, 400),
        })
      })
      .catch(() => !cancelled && setUnavailable(true))
    return () => {
      cancelled = true
    }
  }, [mutate])

  if (!CLIENT_ID) return null
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 text-sm text-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        ou
        <span className="h-px flex-1 bg-line" />
      </div>
      <div ref={container} className="flex min-h-11 justify-center" aria-label="Continuer avec Google" />
      {google.isPending && <p className="text-center text-sm text-muted">Connexion avec Google…</p>}
      {unavailable && <p className="text-center text-sm text-muted">La connexion Google est indisponible pour le moment.</p>}
      <FormError message={google.error?.message} />
    </div>
  )
}
