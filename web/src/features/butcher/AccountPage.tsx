import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { Button } from '../../components/Button'
import { FormError } from '../../components/FormError'
import { TextField } from '../../components/TextField'
import { EditIcon, LogoutIcon } from '../../components/icons/nav'
import { ButcherPage } from '../../layouts/ButcherLayout'
import { ChangePassword } from '../account/ChangePassword'
import { EditProfile } from '../account/EditProfile'
import { WhatsappToggle } from '../account/WhatsappToggle'
import { useAuth } from '../auth/AuthContext'
import { InstallApp } from '../pwa/InstallApp'
import { LegalLinks } from '../legal/LegalPages'

interface Shop {
  name: string | null
  address: string | null
  phone: string | null
  siret: string | null
  vat_number: string | null
  vat_rate: string | null
  effective_vat_rate: string
}

const card = 'flex flex-col gap-3 rounded-[20px] bg-white p-5'

/** The butcher's own account: his details, the shop printed on invoices, settings, security. */
export function ButcherAccountPage() {
  const { user, signOut } = useAuth()
  const [editing, setEditing] = useState(false)
  if (!user) return null

  return (
    <ButcherPage>
      <h1 className="font-display text-[32px] font-bold">Mon compte</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          {editing ? (
            <EditProfile user={user} onDone={() => setEditing(false)} large />
          ) : (
            <section className={card} aria-labelledby="me-title">
              <div className="flex items-center justify-between gap-3">
                <h2 id="me-title" className="text-xl font-bold">Mes informations</h2>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="flex h-12 items-center gap-1.5 rounded-xl px-3 text-lg font-semibold text-brand transition hover:bg-[#FBEDEA] active:scale-95"
                >
                  <EditIcon />
                  Modifier
                </button>
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-lg">
                <dt className="text-muted">Nom</dt>
                <dd>{user.name}</dd>
                <dt className="text-muted">Téléphone</dt>
                <dd>{user.phone.replace(/(\d{2})(?=\d)/g, '$1 ')}</dd>
                <dt className="text-muted">E-mail</dt>
                <dd className="break-all">{user.email || '—'}</dd>
              </dl>
            </section>
          )}
          <ShopForm />
        </div>
        <div className="flex flex-col gap-4">
          <WhatsappToggle label="Nouvelles commandes et alertes sur WhatsApp" large />
          <InstallApp large />
          <section className={card} aria-labelledby="security-title">
            <h2 id="security-title" className="text-xl font-bold">Sécurité</h2>
            <ChangePassword large />
            <button
              type="button"
              onClick={signOut}
              className="flex h-14 items-center justify-center gap-2 rounded-2xl border-2 border-brand bg-white text-lg font-semibold text-brand transition hover:-translate-y-0.5 hover:bg-[#FBEDEA] active:translate-y-0 active:scale-[0.98]"
            >
              <LogoutIcon />
              Se déconnecter
            </button>
          </section>
          <LegalLinks />
        </div>
      </div>
    </ButcherPage>
  )
}

function ShopForm() {
  const queryClient = useQueryClient()
  const shop = useQuery({ queryKey: ['butcher', 'shop'], queryFn: async () => (await api<{ shop: Shop }>('/butcher/shop')).shop })
  const [draft, setDraft] = useState<Partial<Shop> | null>(null)
  const [saved, setSaved] = useState(false)
  const values = { ...shop.data, ...draft }
  const save = useMutation({
    mutationFn: async () => (await api<{ shop: Shop }>('/butcher/shop', { method: 'PATCH', body: { shop: draft } })).shop,
    onSuccess: (updated) => {
      queryClient.setQueryData(['butcher', 'shop'], updated)
      setDraft(null)
      setSaved(true)
    },
  })
  const field = (key: keyof Shop) => ({
    value: values[key] ?? '',
    onChange: (e: { target: { value: string } }) => {
      setSaved(false)
      setDraft((d) => ({ ...d, [key]: e.target.value }))
    },
  })
  const exempt = (values.vat_rate ?? values.effective_vat_rate) === '0.0'

  function submit(event: FormEvent) {
    event.preventDefault()
    save.mutate()
  }

  return (
    <form onSubmit={submit} aria-label="Ma boutique" className={card}>
      <div>
        <h2 className="text-xl font-bold">Ma boutique</h2>
        <p className="text-lg text-muted">Imprimé sur les factures et les relevés.</p>
      </div>
      <TextField large label="Nom de la boutique" placeholder="Boucherie Diallo" {...field('name')} />
      <TextField large label="Adresse" placeholder="12 rue de Belleville, 75020 Paris" {...field('address')} />
      <TextField large label="Téléphone de la boutique" type="tel" {...field('phone')} />
      <TextField large label="SIRET (obligatoire sur une facture)" inputMode="numeric" placeholder="123 456 789 00012" {...field('siret')} />
      <TextField large label="N° de TVA intracommunautaire (facultatif)" {...field('vat_number')} />
      <div className="flex rounded-[14px] bg-sand-deep p-1" role="radiogroup" aria-label="TVA">
        {(
          [
            ['5.5', 'TVA 5,5 %'],
            ['0.0', 'Pas de TVA'],
          ] as const
        ).map(([rate, label]) => (
          <button
            key={rate}
            type="button"
            role="radio"
            aria-checked={exempt ? rate === '0.0' : rate === '5.5'}
            onClick={() => {
              setSaved(false)
              setDraft((d) => ({ ...d, vat_rate: rate }))
            }}
            className={`h-12 flex-1 rounded-[11px] text-lg transition ${(exempt ? rate === '0.0' : rate === '5.5') ? 'bg-white font-bold shadow-sm' : 'text-muted'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {exempt && <p className="text-lg text-muted">Micro-entreprise en franchise : « TVA non applicable, article 293 B du CGI » sur les factures.</p>}
      <FormError message={shop.error?.message ?? save.error?.message} />
      {saved && <p role="status" className="text-lg font-semibold text-success">Boutique enregistrée</p>}
      <Button type="submit" disabled={!draft || save.isPending} className="text-lg!">
        {save.isPending ? 'Enregistrement…' : 'Enregistrer la boutique'}
      </Button>
    </form>
  )
}
