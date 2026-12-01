import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { z } from 'zod'
import { api } from '../../api/client'
import type { Session } from '../../api/types'
import { Button } from '../../components/Button'
import { FormError } from '../../components/FormError'
import { TextField } from '../../components/TextField'
import { useAuth } from '../auth/AuthContext'

const schema = z
  .object({
    current_password: z.string().min(1, 'Entrez votre mot de passe actuel'),
    password: z.string().min(8, 'Au moins 8 caractères'),
    password_confirmation: z.string(),
  })
  .refine((values) => values.password === values.password_confirmation, {
    path: ['password_confirmation'],
    message: 'Les deux mots de passe ne sont pas identiques',
  })
  .refine((values) => values.password !== values.current_password, {
    path: ['password'],
    message: "Choisissez un mot de passe différent de l'actuel",
  })

type Values = z.infer<typeof schema>

/**
 * "Changer mon mot de passe": folded behind one button. The API signs out the
 * other devices and returns a fresh token, so this device stays signed in.
 */
export function ChangePassword({ large = false }: { large?: boolean }) {
  const { signIn } = useAuth()
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState(false)
  const { register, handleSubmit, formState, reset } = useForm<Values>({ resolver: zodResolver(schema) })
  const save = useMutation({
    mutationFn: (values: Values) => api<Session>('/me/password', { method: 'PATCH', body: values }),
    onSuccess: (session) => {
      signIn(session)
      reset()
      setOpen(false)
      setDone(true)
    },
  })
  const text = large ? 'text-lg' : 'text-[15px]'

  if (!open) {
    return (
      <div className="flex flex-col gap-2">
        {done && (
          <p role="status" className={`rounded-2xl bg-[#E4EDE7] p-4 text-success ${text}`}>
            Mot de passe changé. Vos autres appareils ont été déconnectés.
          </p>
        )}
        <Button variant="ghost" className={large ? 'text-lg!' : ''} onClick={() => (setDone(false), setOpen(true))}>
          Changer mon mot de passe
        </Button>
      </div>
    )
  }

  const field = (name: keyof Values, label: string, autoComplete: string) => (
    <TextField
      large={large}
      label={label}
      type="password"
      autoComplete={autoComplete}
      error={formState.errors[name]?.message}
      {...register(name)}
    />
  )

  return (
    <form
      noValidate
      aria-label="Changer mon mot de passe"
      onSubmit={handleSubmit((values) => save.mutate(values))}
      className="flex flex-col gap-4 rounded-2xl bg-white p-4"
    >
      <h2 className={`font-display font-bold ${large ? 'text-[22px]' : 'text-lg'}`}>Changer mon mot de passe</h2>
      {field('current_password', 'Mot de passe actuel', 'current-password')}
      {field('password', 'Nouveau mot de passe', 'new-password')}
      {field('password_confirmation', 'Confirmer le nouveau mot de passe', 'new-password')}
      <FormError message={save.error?.message} />
      <div className="flex gap-3">
        <Button type="button" variant="ghost" className={`flex-1 ${large ? 'text-lg!' : ''}`} onClick={() => (reset(), save.reset(), setOpen(false))}>
          Annuler
        </Button>
        <Button type="submit" className={`flex-1 ${large ? 'text-lg!' : ''}`} disabled={save.isPending}>
          {save.isPending ? 'Enregistrement…' : 'Enregistrer'}
        </Button>
      </div>
    </form>
  )
}
