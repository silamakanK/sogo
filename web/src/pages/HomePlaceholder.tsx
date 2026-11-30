import { Button } from '../components/Button'
import { Logo } from '../components/Logo'
import { useAuth } from '../features/auth/AuthContext'

/** Temporary landing screens until the client space (sprint 2) and butcher space (sprint 3) exist. */
export function HomePlaceholder({ space }: { space: 'client' | 'butcher' }) {
  const { user, signOut } = useAuth()
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col gap-6 px-7 pt-16 pb-10">
      <Logo size={44} />
      <h1 className="font-display text-[28px] font-bold">Bonjour {user?.name}</h1>
      <p className="text-lg text-muted">
        {space === 'butcher'
          ? 'Votre espace boucher arrive bientôt : commandes du jour, stock et tournée.'
          : 'Le catalogue arrive bientôt : vous pourrez commander vos sacs ici.'}
      </p>
      <Button variant="ghost" onClick={signOut} className="mt-auto">
        Se déconnecter
      </Button>
    </main>
  )
}
