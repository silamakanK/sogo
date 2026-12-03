import { useState } from 'react'
import { EditIcon, LogoutIcon } from '../../components/icons/nav'
import { ClientPage } from '../../layouts/ClientLayout'
import { useAuth } from '../auth/AuthContext'
import { InstallApp } from '../pwa/InstallApp'
import { ChangePassword } from './ChangePassword'
import { EditProfile } from './EditProfile'
import { PhotoCredits } from './PhotoCredits'
import { WhatsappToggle } from './WhatsappToggle'
import { LegalLinks } from '../legal/LegalPages'

export function AccountPage() {
  const { user, signOut } = useAuth()
  const [editing, setEditing] = useState(false)
  if (!user) return null
  const rows: [string, string | null][] = [
    ['Type de compte', user.client_type === 'restaurant' ? 'Restaurant' : 'Particulier'],
    ['Téléphone', user.phone.replace(/(\d{2})(?=\d)/g, '$1 ')],
    ['E-mail', user.email],
    ['Adresse', user.address],
  ]
  return (
    <ClientPage>
      <div className="flex flex-col gap-5 px-5 pt-3">
        <h1 className="font-display text-[26px] font-bold">Mon compte</h1>
        {editing ? (
          <EditProfile user={user} onDone={() => setEditing(false)} />
        ) : (
        <div className="rounded-2xl bg-white px-4 py-1">
          <div className="flex items-center justify-between gap-3 border-b border-[#EFE6D9] py-3">
            <span className="text-lg font-semibold">{user.name}</span>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-[15px] font-semibold text-brand transition hover:bg-[#FBEDEA] active:scale-95"
            >
              <EditIcon />
              Modifier
            </button>
          </div>
          <dl>
            {rows.map(([label, value], index) => (
              <div key={label} className={`py-3 ${index === rows.length - 1 ? '' : 'border-b border-[#EFE6D9]'}`}>
                <dt className="text-[13px] text-muted">{label}</dt>
                <dd className="text-[15px]">{value || '—'}</dd>
              </div>
            ))}
          </dl>
        </div>
        )}
        <WhatsappToggle label="Être prévenu sur WhatsApp quand ma commande avance" />
        <InstallApp />
        <section className="flex flex-col gap-3 rounded-2xl bg-white p-4" aria-labelledby="security-title">
          <h2 id="security-title" className="text-lg font-semibold">Sécurité</h2>
          <ChangePassword />
          <button
            type="button"
            onClick={signOut}
            className="flex h-14 items-center justify-center gap-2 rounded-[14px] border-2 border-brand bg-white text-[17px] font-semibold text-brand transition hover:-translate-y-0.5 hover:bg-[#FBEDEA] active:translate-y-0 active:scale-[0.98]"
          >
            <LogoutIcon />
            Se déconnecter
          </button>
        </section>
        <PhotoCredits />
        <LegalLinks />
      </div>
    </ClientPage>
  )
}
