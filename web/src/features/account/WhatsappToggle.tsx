import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { User } from '../../api/types'
import { FormError } from '../../components/FormError'
import { useAuth } from '../auth/AuthContext'
import { useFeatures } from '../../lib/features'

/** Opt-in to WhatsApp messages (required by WhatsApp before any business message). */
export function WhatsappToggle({ label, large = false }: { label: string; large?: boolean }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: async (value: boolean) => (await api<{ user: User }>('/me', { method: 'PATCH', body: { user: { whatsapp_opt_in: value } } })).user,
    onSuccess: (updated) => queryClient.setQueriesData<User>({ queryKey: ['me'] }, updated),
  })
  const features = useFeatures()
  if (!user) return null
  const on = save.isPending ? Boolean(save.variables) : Boolean(user.whatsapp_opt_in)
  // Without the Meta keys on the server, nothing can be sent: say so instead of a switch that does nothing.
  const unavailable = features.data?.whatsapp === false

  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-white p-4">
      <label className={`flex items-center justify-between gap-4 ${large ? 'text-lg' : 'text-[15px]'}`}>
        <span>{label}</span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={label}
          disabled={save.isPending || unavailable}
          onClick={() => save.mutate(!on)}
          className={`relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-50 ${on && !unavailable ? 'bg-success' : 'bg-line'}`}
        >
          <span className={`absolute top-1 size-6 rounded-full bg-white shadow transition-all ${on && !unavailable ? 'left-7' : 'left-1'}`} />
        </button>
      </label>
      {unavailable && (
        <p className={`text-muted ${large ? 'text-lg' : 'text-[13px]'}`}>
          {user.role === 'butcher'
            ? 'Pas encore activé : il faut connecter un compte WhatsApp Business (voir le README, partie WhatsApp).'
            : 'Bientôt disponible : votre boucher n’a pas encore activé WhatsApp.'}
        </p>
      )}
      <FormError message={save.error?.message} />
    </div>
  )
}
