import { Link } from 'react-router-dom'
import { AlertIcon } from '../../components/icons/Alert'
import { FormError } from '../../components/FormError'
import { ButcherPage } from '../../layouts/ButcherLayout'
import { formatCents } from '../../lib/money'
import { ChangePassword } from '../account/ChangePassword'
import { WhatsappToggle } from '../account/WhatsappToggle'
import { useAuth } from '../auth/AuthContext'
import { InstallApp } from '../pwa/InstallApp'
import { ConfirmButton } from './ConfirmButton'
import { useToday } from './api'
import { VoiceAssistant } from './VoiceAssistant'

const longDate = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })

function plural(count: number, one: string, many: string) {
  return `${count} ${count > 1 ? many : one}`
}

export function TodayPage() {
  const today = useToday()
  const date = longDate.format(new Date())
  const data = today.data

  return (
    <ButcherPage>
      <div className="flex items-center justify-between">
        <div>
          <div className="text-lg text-muted">{date.charAt(0).toUpperCase() + date.slice(1)}</div>
          <h1 className="font-display text-[32px] font-bold">Aujourd'hui</h1>
        </div>
        <span className="font-display text-[26px] font-extrabold text-brand">sogo</span>
      </div>

      {today.isError && <FormError message={today.error.message} />}

      <Tile
        to="/boucher/commandes"
        count={data?.to_prepare.count}
        color="bg-brand text-white"
        title="À préparer"
        detail={
          data
            ? data.to_prepare.new_count > 0
              ? `${plural(data.to_prepare.new_count, 'nouvelle', 'nouvelles')} à valider`
              : 'Rien de nouveau'
            : '…'
        }
      />
      <Tile
        to="/boucher/commandes?vue=pretes"
        count={data?.to_deliver.count}
        color="bg-ochre text-ink"
        title="À livrer"
        detail={
          data
            ? data.to_deliver.pickup_count > 0
              ? `+ ${plural(data.to_deliver.pickup_count, 'retrait', 'retraits')} en boutique`
              : 'Voir les commandes prêtes'
            : '…'
        }
      />
      <Tile
        to="/boucher/argent"
        count={data?.to_collect.count}
        color="bg-success text-white"
        title="À encaisser"
        detail={data ? `Restaurants : ${formatCents(data.to_collect.amount_cents)}` : '…'}
      />

      <Link
        to="/boucher/messages"
        className="flex min-h-14 items-center justify-between rounded-2xl bg-white px-5 py-3.5 text-ink no-underline"
      >
        <span className="text-lg font-semibold">Messages des clients</span>
        {data && data.unread_messages > 0 ? (
          <span className="rounded-full bg-brand px-3 py-1 text-lg font-bold text-white">
            {data.unread_messages} non lu{data.unread_messages > 1 ? 's' : ''}
          </span>
        ) : (
          <span className="text-lg text-muted">Voir</span>
        )}
      </Link>

      {data?.alerts.map((alert) => (
        <Link
          key={alert.bag_format_id}
          to="/boucher/stock"
          className="flex min-h-14 items-center gap-3 rounded-2xl bg-[#FBEDEA] px-4 py-3.5 text-[#6E1F14] no-underline"
        >
          <span className="text-brand">
            <AlertIcon />
          </span>
          <span className="text-lg font-semibold">{alert.message}</span>
        </Link>
      ))}

      <VoiceAssistant />
      <WhatsappToggle label="Nouvelles commandes et alertes sur WhatsApp" large />
      <SignOut />
    </ButcherPage>
  )
}

function Tile({ to, count, color, title, detail }: {
  to: string
  count: number | undefined
  color: string
  title: string
  detail: string
}) {
  return (
    <Link to={to} className="flex items-center gap-4 rounded-[20px] bg-white px-5 py-[18px] no-underline shadow-sm hover:shadow">
      <span className={`flex size-16 shrink-0 items-center justify-center rounded-[18px] font-display text-[32px] font-extrabold ${color}`}>
        {count ?? '–'}
      </span>
      <span className="flex-1">
        <span className="block text-xl font-bold text-ink">{title}</span>
        <span className="block text-lg text-muted">{detail}</span>
      </span>
    </Link>
  )
}

function SignOut() {
  const { user, signOut } = useAuth()
  return (
    <section className="mt-2 flex flex-col gap-2 border-t border-[#E2D6C6] pt-4">
      {user && <p className="text-lg text-muted">Connecté : {user.name}</p>}
      <InstallApp large />
      <ChangePassword large />
      <div className="flex">
        <ConfirmButton label="Se déconnecter" confirmLabel="Toucher encore pour se déconnecter" onConfirm={signOut} />
      </div>
    </section>
  )
}
