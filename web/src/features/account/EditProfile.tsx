import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { User } from '../../api/types'
import { Button } from '../../components/Button'
import { FormError } from '../../components/FormError'
import { TextField } from '../../components/TextField'

/** The customer corrects their own name, phone, email and delivery address. */
export function EditProfile({ user, onDone, large = false }: { user: User; onDone: () => void; large?: boolean }) {
  const queryClient = useQueryClient()
  const [form, setForm] = useState({ name: user.name, phone: user.phone, email: user.email ?? '', address: user.address ?? '' })
  const save = useMutation({
    mutationFn: async () =>
      (await api<{ user: User }>('/me', {
        method: 'PATCH',
        body: { user: { ...form, email: form.email.trim() || null, address: form.address.trim() || null } },
      })).user,
    onSuccess: (updated) => {
      queryClient.setQueriesData<User>({ queryKey: ['me'] }, updated)
      onDone()
    },
  })
  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    save.mutate()
  }

  return (
    <form onSubmit={submit} aria-label="Modifier mes informations" className="flex flex-col gap-4 rounded-2xl bg-white p-4">
      <h2 className={`font-display font-bold ${large ? 'text-[22px]' : 'text-lg'}`}>Modifier mes informations</h2>
      <TextField large={large} label="Nom" autoComplete="name" required {...field('name')} />
      <TextField large={large} label="Téléphone (sert à se connecter)" type="tel" inputMode="tel" autoComplete="tel" required {...field('phone')} />
      <TextField large={large} label="E-mail" type="email" autoComplete="email" {...field('email')} />
      <TextField large={large} label={user.role === 'butcher' ? 'Adresse' : 'Adresse de livraison'} autoComplete="street-address" {...field('address')} />
      <FormError message={save.error?.message} />
      <div className="flex gap-3">
        <Button type="button" variant="ghost" className="flex-1" onClick={onDone}>
          Annuler
        </Button>
        <Button type="submit" className="flex-1" disabled={save.isPending}>
          {save.isPending ? 'Enregistrement…' : 'Enregistrer'}
        </Button>
      </div>
    </form>
  )
}
