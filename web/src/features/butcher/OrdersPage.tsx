import { useNavigate, useSearchParams } from 'react-router-dom'
import type { ButcherOrder } from '../../api/types'
import { FormError } from '../../components/FormError'
import { ButcherPage } from '../../layouts/ButcherLayout'
import { formatCents } from '../../lib/money'
import { describeSlot } from '../cart/slots'
import { useOpenConversation } from '../chat/api'
import { statusBadge, TONE_CLASSES } from '../orders/status'
import { useButcherOrders, useTransition, type OrdersView } from './api'
import { PdfButton } from '../../components/PdfButton'
import { ChatIcon, CheckIcon, FileIcon, PhoneIcon } from '../../components/icons/nav'
import { ConfirmButton } from './ConfirmButton'

const VIEWS: { value: OrdersView; label: string }[] = [
  { value: 'a_preparer', label: 'À préparer' },
  { value: 'pretes', label: 'Prêtes' },
  { value: 'terminees', label: 'Terminées' },
]

// Call / write / invoice: white buttons that lift slightly on hover and press in on tap.
const SECONDARY =
  'flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-line bg-white text-lg font-semibold text-ink transition duration-150 hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-md focus-visible:ring-4 focus-visible:ring-brand/20 focus-visible:outline-none active:translate-y-0 active:scale-[0.98]'

const DESTRUCTIVE: Record<string, string> = { refuse: 'Confirmer le refus', cancel: "Confirmer l'annulation" }

export function ButcherOrdersPage() {
  const [params, setParams] = useSearchParams()
  const view = (VIEWS.find((v) => v.value === params.get('vue'))?.value ?? 'a_preparer') as OrdersView
  const orders = useButcherOrders(view)
  const transition = useTransition()

  return (
    <ButcherPage>
      <h1 className="font-display text-[32px] font-bold">Commandes</h1>
      <div className="flex rounded-[14px] bg-sand-deep p-1" role="tablist" aria-label="Quelles commandes">
        {VIEWS.map((v) => (
          <button
            key={v.value}
            type="button"
            role="tab"
            aria-selected={view === v.value}
            onClick={() => setParams(v.value === 'a_preparer' ? {} : { vue: v.value })}
            className={`h-12 flex-1 rounded-[11px] text-lg ${view === v.value ? 'bg-white font-bold text-ink shadow-sm' : 'text-muted'}`}
          >
            {v.label}
          </button>
        ))}
      </div>

      <FormError message={transition.error?.message} />
      {orders.isPending && <p className="py-10 text-center text-muted">Chargement…</p>}
      {orders.isError && <FormError message={orders.error.message} />}
      {orders.isSuccess && orders.data.length === 0 && (
        <p className="rounded-2xl bg-white p-5 text-center text-muted">Aucune commande ici.</p>
      )}

      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {orders.data?.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            busy={transition.isPending && transition.variables?.orderId === order.id}
            onEvent={(event) => transition.mutate({ orderId: order.id, event })}
          />
        ))}
      </div>
    </ButcherPage>
  )
}

function OrderCard({ order, busy, onEvent }: { order: ButcherOrder; busy: boolean; onEvent: (event: string) => void }) {
  const navigate = useNavigate()
  const openConversation = useOpenConversation()
  const badge = statusBadge(order.status)
  const when = describeSlot(order.requested_for)
  const primary = order.available_events.filter((e) => !(e.name in DESTRUCTIVE))
  const destructive = order.available_events.filter((e) => e.name in DESTRUCTIVE)
  const isRestaurant = order.customer.client_type === 'restaurant'

  return (
    <article className="flex flex-col gap-3 rounded-[20px] bg-white p-4 shadow-sm transition-shadow hover:shadow-md" aria-label={`Commande n° ${order.id}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xl font-bold">{order.customer.name}</div>
          <div className="text-lg text-muted">
            n° {order.id} · {isRestaurant ? 'Restaurant' : 'Particulier'}
          </div>
        </div>
        <span className={`shrink-0 rounded-[10px] px-3 py-1.5 text-lg font-semibold ${TONE_CLASSES[badge.tone]}`}>
          {badge.label}
        </span>
      </div>

      <ul className="flex flex-col gap-1 rounded-xl bg-sand px-4 py-3">
        {order.items.map((item) => (
          <li key={item.id} className="text-lg">
            <b>{item.quantity} ×</b> {item.product_name}
            {item.weight_kg ? ` ${item.weight_kg} kg` : ''}
          </li>
        ))}
      </ul>

      <div className="text-lg">
        <b>{order.fulfillment === 'delivery' ? 'Livraison' : 'Retrait en boutique'}</b>
        {when ? ` ${when}` : ''}
        {order.fulfillment === 'delivery' && order.delivery_address && (
          <div className="text-muted">{order.delivery_address}</div>
        )}
        <div className="text-muted">
          {formatCents(order.total_cents)} · {isRestaurant ? 'solde de la semaine' : order.paid_at ? 'payé' : 'espèces à la remise'}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <a href={`tel:${order.customer.phone}`} className={`${SECONDARY} no-underline`}>
          <PhoneIcon />
          Appeler
        </a>
        <button
          type="button"
          onClick={() => openConversation.mutate(order.customer.id, { onSuccess: (c) => navigate(`/boucher/messages/${c.id}`) })}
          className={SECONDARY}
        >
          <ChatIcon />
          Écrire
        </button>
        {(order.status === 'delivered' || order.status === 'picked_up') && (
          <PdfButton
            path={`/orders/${order.id}/invoice`}
            filename={`facture-commande-${order.id}.pdf`}
            label="Facture"
            ariaLabel={`Facture de la commande n° ${order.id}`}
            className={SECONDARY}
            icon={<FileIcon />}
          />
        )}
      </div>
      <div className="flex flex-col gap-2">
        {primary.map((event) => (
          <button
            key={event.name}
            type="button"
            disabled={busy}
            onClick={() => onEvent(event.name)}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(180deg,#3A7257,#2F5D46)] text-lg font-bold text-white shadow-[0_6px_16px_-8px_rgba(47,93,70,0.9)] transition duration-150 hover:-translate-y-0.5 hover:shadow-[0_10px_22px_-10px_rgba(47,93,70,0.9)] hover:brightness-110 focus-visible:ring-4 focus-visible:ring-success/30 focus-visible:outline-none active:translate-y-0 active:scale-[0.98] disabled:translate-y-0 disabled:opacity-50 disabled:shadow-none"
          >
            {busy ? 'Un instant…' : (
              <>
                <CheckIcon />
                {event.label}
              </>
            )}
          </button>
        ))}
      </div>
      {destructive.length > 0 && (
        <div className="flex gap-2">
          {destructive.map((event) => (
            <ConfirmButton
              key={event.name}
              label={event.label}
              confirmLabel={DESTRUCTIVE[event.name]}
              disabled={busy}
              onConfirm={() => onEvent(event.name)}
            />
          ))}
        </div>
      )}
    </article>
  )
}
