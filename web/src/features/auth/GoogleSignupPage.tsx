import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import type { ClientType } from '../../api/types'
import { Button } from '../../components/Button'
import { FormError } from '../../components/FormError'
import { Segmented } from '../../components/Segmented'
import { TextField } from '../../components/TextField'
import { authApi, type GoogleProfile } from './api'
import { useAuth } from './AuthContext'
import { AuthLayout } from './AuthLayout'
import { CLIENT_TYPE_OPTIONS } from './clientTypes'

/** After "Continuer avec Google" for a new person: Sogo still needs a phone and the account type. */
export function GoogleSignupPage() {
  const state = useLocation().state as { signupToken?: string; profile?: GoogleProfile } | null
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ client_type: 'restaurant' as ClientType, name: state?.profile?.name ?? '', phone: '', address: '', whatsapp_opt_in: false })
  const signup = useMutation({
    mutationFn: () =>
      authApi.googleSignup(state!.signupToken!, { ...form, address: form.address.trim() || undefined }),
    onSuccess: (session) => {
      signIn(session)
      navigate('/', { replace: true })
    },
  })

  if (!state?.signupToken) return <Navigate to="/connexion" replace />

  function submit(event: FormEvent) {
    event.preventDefault()
    signup.mutate()
  }

  return (
    <AuthLayout title="Encore une étape" subtitle={`Compte Google : ${state.profile?.email ?? ''}. Votre boucher a besoin de votre téléphone.`}>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <Segmented label="Type de compte" options={CLIENT_TYPE_OPTIONS} value={form.client_type} onChange={(client_type) => setForm((f) => ({ ...f, client_type }))} />
        <TextField label={form.client_type === 'restaurant' ? 'Nom du restaurant' : 'Nom'} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
        <TextField label="Téléphone" type="tel" inputMode="tel" autoComplete="tel" placeholder="06 12 34 56 78" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
        <TextField label="Adresse de livraison (facultatif)" autoComplete="street-address" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} />
        <label className="flex items-center gap-3 text-[15px]">
          <input type="checkbox" checked={form.whatsapp_opt_in} onChange={(e) => setForm((f) => ({ ...f, whatsapp_opt_in: e.target.checked }))} className="size-5 accent-brand" />
          Recevoir les notifications WhatsApp
        </label>
        <FormError message={signup.error?.message} />
        <Button type="submit" disabled={signup.isPending}>
          {signup.isPending ? 'Création…' : 'Créer mon compte'}
        </Button>
      </form>
    </AuthLayout>
  )
}
