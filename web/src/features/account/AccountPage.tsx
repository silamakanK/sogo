import { Button } from '../../components/Button'
import { ClientPage } from '../../layouts/ClientLayout'
import { useAuth } from '../auth/AuthContext'
import { InstallApp } from '../pwa/InstallApp'
import { ChangePassword } from './ChangePassword'
import { PhotoCredits } from './PhotoCredits'
import { WhatsappToggle } from './WhatsappToggle'

export function AccountPage() {
  const { user, signOut } = useAuth()
  if (!user) return null
  const rows: [string, string | null][] = [
    ['Type de compte', user.client_type === 'restaurant' ? 'Restaurant' : 'Particulier'],
    ['Téléphone', user.phone.replace(/(\d{2})(?=\d)/g, '$1 ')],
    ['E-mail', user.email],
    ['Adresse', user.address],
  ]
  return (
    <ClientPage>
      <div className="flex flex-col gap-5 px-5 pt-[52px]">
        <h1 className="font-display text-[26px] font-bold">Mon compte</h1>
        <div className="rounded-2xl bg-white px-4 py-1">
          <div className="border-b border-[#EFE6D9] py-3 text-lg font-semibold">{user.name}</div>
          <dl>
            {rows.map(([label, value], index) => (
              <div key={label} className={`py-3 ${index === rows.length - 1 ? '' : 'border-b border-[#EFE6D9]'}`}>
                <dt className="text-[13px] text-muted">{label}</dt>
                <dd className="text-[15px]">{value || '—'}</dd>
              </div>
            ))}
          </dl>
        </div>
        <WhatsappToggle label="Être prévenu sur WhatsApp quand ma commande avance" />
        <p className="text-sm text-muted">Pour modifier vos informations, écrivez à votre boucher.</p>
        <InstallApp />
        <ChangePassword />
        <Button variant="ghost" onClick={signOut}>
          Se déconnecter
        </Button>
        <PhotoCredits />
      </div>
    </ClientPage>
  )
}
