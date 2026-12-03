import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { ClientType, Customer } from '../../api/types'
import { Button } from '../../components/Button'
import { FormError } from '../../components/FormError'
import { BackIcon } from '../../components/icons'
import { EditIcon } from '../../components/icons/nav'
import { ButcherPage } from '../../layouts/ButcherLayout'
import { useOpenConversation } from '../chat/api'
import { useCustomers, useResetCustomerPassword, useSaveCustomer } from './api'
import { ConfirmButton } from './ConfirmButton'

const inputClass = 'h-14 w-full rounded-xl border-2 border-line bg-white px-3 text-lg outline-none focus:border-brand'

export function CustomersPage() {
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const customers = useCustomers(query.trim())

  return (
    <ButcherPage>
      <div className="flex items-center gap-3">
        <Link to="/boucher/produits" aria-label="Retour aux produits" className="flex size-12 items-center justify-center rounded-xl bg-white text-ink">
          <BackIcon />
        </Link>
        <h1 className="font-display text-[28px] font-bold">Mes clients</h1>
      </div>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Chercher un nom ou un téléphone"
        aria-label="Chercher un client"
        className={inputClass}
      />
      <button type="button" onClick={() => setCreating((v) => !v)} className="h-14 rounded-2xl bg-brand text-lg font-bold text-white">
        {creating ? 'Fermer' : '+ Nouveau client'}
      </button>
      {creating && <NewCustomerForm onDone={() => setCreating(false)} />}
      {customers.isError && <FormError message={customers.error.message} />}
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {customers.data?.map((customer) => (
          <CustomerCard key={customer.id} customer={customer} />
        ))}
      </div>
      {customers.isSuccess && customers.data.length === 0 && (
        <p className="rounded-2xl bg-white p-5 text-center text-lg text-muted">Aucun client trouvé.</p>
      )}
    </ButcherPage>
  )
}

function CustomerCard({ customer }: { customer: Customer }) {
  const save = useSaveCustomer()
  const openConversation = useOpenConversation()
  const resetPassword = useResetCustomerPassword()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  if (editing) return <EditCustomerForm customer={customer} onDone={() => setEditing(false)} />

  return (
    <article aria-label={customer.name} className={`flex flex-col gap-2 rounded-[20px] bg-white p-4 ${customer.active ? '' : 'opacity-60'}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-xl font-bold">{customer.name}</div>
          <div className="text-lg text-muted">
            {customer.client_type === 'restaurant' ? 'Restaurant' : 'Particulier'} · {customer.orders_count} commande
            {customer.orders_count > 1 ? 's' : ''}
            {customer.active ? '' : ' · désactivé'}
          </div>
          {customer.address && <div className="text-lg text-muted">{customer.address}</div>}
        </div>
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label={`Modifier ${customer.name}`}
          className="flex h-12 shrink-0 items-center gap-1.5 rounded-xl px-3 text-lg font-semibold text-brand transition hover:bg-[#FBEDEA] active:scale-95"
        >
          <EditIcon />
          Modifier
        </button>
      </div>
      <FormError message={save.error?.message ?? openConversation.error?.message ?? resetPassword.error?.message} />
      <div className="flex gap-2">
        <a href={`tel:${customer.phone}`} className="flex h-14 flex-1 items-center justify-center rounded-2xl border-2 border-line text-lg font-semibold text-ink no-underline">
          Appeler
        </a>
        <button
          type="button"
          onClick={() => openConversation.mutate(customer.id, { onSuccess: (c) => navigate(`/boucher/messages/${c.id}`) })}
          className="h-14 flex-1 rounded-2xl border-2 border-line text-lg font-semibold"
        >
          Écrire
        </button>
        <button
          type="button"
          disabled={save.isPending}
          onClick={() => save.mutate({ id: customer.id, customer: { active: !customer.active } })}
          className="h-14 flex-1 rounded-2xl border-2 border-line text-lg font-semibold"
        >
          {customer.active ? 'Désactiver' : 'Réactiver'}
        </button>
      </div>
      {resetPassword.data ? (
        <NewPassword customer={customer} password={resetPassword.data.password} onClose={() => resetPassword.reset()} />
      ) : (
        <div className="flex">
          <ConfirmButton
            label="Mot de passe oublié"
            confirmLabel="Lui donner un nouveau mot de passe"
            disabled={resetPassword.isPending}
            onConfirm={() => resetPassword.mutate(customer.id)}
          />
        </div>
      )}
    </article>
  )
}

/** Shown once after a reset: the butcher reads it out on the phone or sends it by SMS. */
function NewPassword({ customer, password, onClose }: { customer: Customer; password: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false)
  const sms = `Bonjour, votre nouveau mot de passe Sogo : ${password}. Connectez-vous sur ${window.location.origin} avec votre numéro de téléphone, puis changez-le dans « Mon compte ».`

  async function copy() {
    await navigator.clipboard?.writeText(password)
    setCopied(true)
  }

  return (
    <div role="status" className="flex flex-col gap-3 rounded-2xl border-2 border-success bg-[#EEF5F0] p-4">
      <div className="text-lg">
        Nouveau mot de passe de {customer.name} :
        <div className="mt-1 font-mono text-[28px] font-bold tracking-[0.15em] select-all">{password}</div>
      </div>
      <p className="text-lg text-muted">
        Donnez-le-lui au téléphone ou par SMS. Il ne sera plus affiché ensuite. Ses autres appareils sont déconnectés.
      </p>
      <div className="flex flex-wrap gap-2">
        <a
          href={`sms:${customer.phone}?body=${encodeURIComponent(sms)}`}
          className="flex h-14 flex-1 items-center justify-center rounded-2xl bg-success px-4 text-lg font-bold text-white no-underline hover:text-white"
        >
          Envoyer par SMS
        </a>
        <button type="button" onClick={copy} className="h-14 flex-1 rounded-2xl border-2 border-line bg-white px-4 text-lg font-semibold">
          {copied ? 'Copié' : 'Copier'}
        </button>
        <button type="button" onClick={onClose} className="h-14 flex-1 rounded-2xl border-2 border-line bg-white px-4 text-lg font-semibold">
          Fermer
        </button>
      </div>
    </div>
  )
}

function NewCustomerForm({ onDone }: { onDone: () => void }) {
  const save = useSaveCustomer()
  const [form, setForm] = useState({ client_type: 'restaurant' as ClientType, name: '', phone: '', address: '', password: '' })
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))

  function submit(event: FormEvent) {
    event.preventDefault()
    save.mutate({ customer: { ...form, address: form.address || undefined } }, { onSuccess: onDone })
  }

  return (
    <form onSubmit={submit} aria-label="Nouveau client" className="flex flex-col gap-3 rounded-[20px] border-2 border-brand bg-white p-4">
      <ClientTypeChoice value={form.client_type} onChange={(client_type) => setForm((f) => ({ ...f, client_type }))} />
      <label className="flex flex-col gap-1 text-lg">Nom<input value={form.name} onChange={set('name')} className={inputClass} /></label>
      <label className="flex flex-col gap-1 text-lg">Téléphone<input type="tel" value={form.phone} onChange={set('phone')} className={inputClass} /></label>
      <label className="flex flex-col gap-1 text-lg">Adresse<input value={form.address} onChange={set('address')} className={inputClass} /></label>
      <label className="flex flex-col gap-1 text-lg">
        Mot de passe à lui donner
        <input value={form.password} onChange={set('password')} placeholder="8 caractères minimum" className={inputClass} />
      </label>
      <FormError message={save.error?.message} />
      <Button type="submit" disabled={save.isPending} className="h-14 text-lg">
        Créer le compte
      </Button>
    </form>
  )
}

function EditCustomerForm({ customer, onDone }: { customer: Customer; onDone: () => void }) {
  const save = useSaveCustomer()
  const [form, setForm] = useState({
    client_type: (customer.client_type ?? 'individual') as ClientType,
    name: customer.name,
    phone: customer.phone,
    email: customer.email ?? '',
    address: customer.address ?? '',
  })
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))

  function submit(event: FormEvent) {
    event.preventDefault()
    save.mutate(
      { id: customer.id, customer: { ...form, email: form.email.trim() || null, address: form.address.trim() || null } },
      { onSuccess: onDone },
    )
  }

  return (
    <form onSubmit={submit} aria-label={`Modifier ${customer.name}`} className="flex flex-col gap-3 rounded-[20px] border-2 border-brand bg-white p-4">
      <h2 className="text-xl font-bold">Modifier {customer.name}</h2>
      <ClientTypeChoice value={form.client_type} onChange={(client_type) => setForm((f) => ({ ...f, client_type }))} />
      <label className="flex flex-col gap-1 text-lg">Nom<input value={form.name} onChange={set('name')} required className={inputClass} /></label>
      <label className="flex flex-col gap-1 text-lg">Téléphone<input type="tel" value={form.phone} onChange={set('phone')} required className={inputClass} /></label>
      <label className="flex flex-col gap-1 text-lg">E-mail<input type="email" value={form.email} onChange={set('email')} className={inputClass} /></label>
      <label className="flex flex-col gap-1 text-lg">Adresse<input value={form.address} onChange={set('address')} className={inputClass} /></label>
      <FormError message={save.error?.message} />
      <div className="flex gap-2">
        <Button type="button" variant="ghost" onClick={onDone} className="h-14 flex-1 text-lg">
          Annuler
        </Button>
        <Button type="submit" disabled={save.isPending} className="h-14 flex-1 text-lg">
          {save.isPending ? 'Enregistrement…' : 'Enregistrer'}
        </Button>
      </div>
    </form>
  )
}

function ClientTypeChoice({ value, onChange }: { value: ClientType; onChange: (value: ClientType) => void }) {
  return (
    <div className="flex rounded-[14px] bg-sand-deep p-1" role="radiogroup" aria-label="Type de client">
      {(
        [
          ['restaurant', 'Restaurant'],
          ['individual', 'Particulier'],
        ] as const
      ).map(([option, label]) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={value === option}
          onClick={() => onChange(option)}
          className={`h-12 flex-1 rounded-[11px] text-lg transition ${value === option ? 'bg-white font-bold shadow-sm' : 'text-muted hover:text-ink'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
