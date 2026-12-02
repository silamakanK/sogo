import { useEffect, useState } from 'react'
import { Button } from '../../components/Button'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function isStandalone() {
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
}

/**
 * "Installer l'application": Chrome/Edge/Android give an install prompt; Safari on
 * iPhone has none, so it gets the two steps to follow. Hidden once installed.
 */
export function InstallApp({ large = false }: { large?: boolean }) {
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(isStandalone)

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setPrompt(event as BeforeInstallPromptEvent)
    }
    const onInstalled = () => setInstalled(true)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed) return null
  const text = large ? 'text-lg' : 'text-[15px]'

  if (prompt) {
    return (
      <Button
        variant="ghost"
        className={large ? 'text-lg!' : ''}
        onClick={async () => {
          await prompt.prompt()
          const choice = await prompt.userChoice
          setPrompt(null)
          if (choice.outcome === 'accepted') setInstalled(true)
        }}
      >
        Installer l'application sur ce téléphone
      </Button>
    )
  }

  if (isIos()) {
    return (
      <p className={`rounded-2xl bg-white p-4 ${text}`}>
        <strong>Installer Sogo sur l'iPhone :</strong> touchez le bouton Partager de Safari, puis « Sur l'écran d'accueil ».
      </p>
    )
  }
  return null
}
