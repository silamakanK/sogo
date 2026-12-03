import { Link, useLocation } from 'react-router-dom'
import type { Order } from '../../api/types'
import { FormError } from '../../components/FormError'
import { ClientPage } from '../../layouts/ClientLayout'
import { formatCents } from '../../lib/money'
import { describeSlot } from '../cart/slots'
import { useAuth } from '../auth/AuthContext'
import { useOrders, useReorder } from './api'
import { BalanceCard } from './BalanceCard'
import { PdfButton } from '../../components/PdfButton'
import { TONE_CLASSES, isFinal, orderSummary, progressSteps, statusBadge } from './status'

const shortDate = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' })

export function OrdersPage() {
  const { user } = useAuth()
  const orders = useOrders()
  const reorder = useReorder()
  const location = useLocation()
  const placed = (location.state as { placed?: number[] } | null)?.placed

  const active = orders.data?.filter((o) => !isFinal(o)) ?? []
  const history = orders.data?.filter(isFinal) ?? []
  const reordered = reorder.data?.map((o) => o.id)
  const confirmation = reordered ?? placed

  return (
    <ClientPage>
      <div className="flex flex-col gap-4 px-5 pt-3">
        <h1 className="font-display text-[26px] font-bold">Mes commandes</h1>

        {confirmation && confirmation.length > 0 && (
          <p role="status" className="rounded-xl bg-[#DCEBE2] px-4 py-3 text-[15px] font-medium text-success">
            {confirmation.length > 1
              ? `Commandes n° ${confirmation.join(' et ')} envoyées au boucher.`
              : `Commande n° ${confirmation[0]} envoyée au boucher.`}
          </p>
        )}
        <FormError message={reorder.error?.message} />

        {orders.isPending && <p className="py-10 text-center text-muted">Chargement…</p>}
        {orders.isError && <FormError message={orders.error.message} />}

        {orders.isSuccess && orders.data.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-lg text-muted">Aucune commande pour l’instant.</p>
            <Link to="/" className="font-semibold">Commander</Link>
          </div>
        )}

        <div className="grid items-start gap-4 md:grid-cols-2">
          {active.map((order) => (
            <ActiveOrderCard key={order.id} order={order} />
          ))}
        </div>

        {user?.client_type === 'restaurant' && <BalanceCard />}

        {history.length > 0 && (
          <>
            <h2 className="text-[15px] font-semibold">Historique</h2>
            <ul className="rounded-2xl bg-white px-4 py-1">
              {history.map((order, index) => (
                <li
                  key={order.id}
                  className={`flex items-center gap-2.5 py-3 ${index === history.length - 1 ? '' : 'border-b border-[#EFE6D9]'}`}
                >
                  <div className="flex-1">
                    <div className="text-[15px] font-semibold">
                      n° {order.id} · {orderSummary(order)}
                    </div>
                    <div className="text-[13px] text-muted">
                      {statusBadge(order.status).label} · {shortDate.format(new Date(order.requested_for ?? order.created_at))} ·{' '}
                      {formatCents(order.total_cents)}
                    </div>
                  </div>
                  {(order.status === 'delivered' || order.status === 'picked_up') && (
                    <PdfButton
                      path={`/orders/${order.id}/invoice`}
                      filename={`facture-commande-${order.id}.pdf`}
                      label="Facture"
                      ariaLabel={`Facture de la commande n° ${order.id}`}
                      className="h-11 px-2 text-sm text-brand"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => reorder.mutate(order.id)}
                    disabled={reorder.isPending}
                    aria-label={`Recommander la commande n° ${order.id}`}
                    className="h-11 rounded-xl border border-brand px-3.5 text-sm font-semibold text-brand hover:bg-[#FBEDEA] disabled:opacity-50"
                  >
                    Recommander
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </ClientPage>
  )
}

function ActiveOrderCard({ order }: { order: Order }) {
  const badge = statusBadge(order.status)
  const steps = progressSteps(order)
  const when = describeSlot(order.requested_for)
  const mode = order.fulfillment === 'delivery' ? 'Livraison' : 'Retrait'

  return (
    <article className="flex flex-col gap-3.5 rounded-2xl bg-white p-4" aria-label={`Commande n° ${order.id}`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="font-semibold">Commande n° {order.id}</div>
          <div className="text-[13px] text-muted">
            {orderSummary(order)} · {mode}
            {when ? ` ${when}` : ''} · {formatCents(order.total_cents)}
          </div>
        </div>
        <span className={`shrink-0 rounded-[10px] px-2.5 py-1.5 text-xs font-semibold ${TONE_CLASSES[badge.tone]}`}>
          {badge.label}
        </span>
      </div>
      <div className="flex items-center gap-1.5" aria-hidden="true">
        {steps.map((step) => (
          <span
            key={step.label}
            className={`h-1.5 flex-1 rounded-full ${
              step.state === 'done' ? 'bg-success' : step.state === 'current' ? 'bg-ochre' : 'bg-[#E2D6C6]'
            }`}
          />
        ))}
      </div>
      <ol className="flex justify-between text-[11px] text-muted" aria-label="Étapes">
        {steps.map((step) => (
          <li
            key={step.label}
            aria-current={step.state === 'current' ? 'step' : undefined}
            className={step.state === 'current' ? 'font-semibold text-ink' : ''}
          >
            {step.label}
          </li>
        ))}
      </ol>
      <Link to="/messages" className="text-sm font-semibold">
        Écrire au boucher
      </Link>
    </article>
  )
}
