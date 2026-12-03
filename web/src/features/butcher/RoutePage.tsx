import { FormError } from '../../components/FormError'
import { ButcherPage } from '../../layouts/ButcherLayout'
import { formatCents } from '../../lib/money'
import { orderSummary } from '../orders/status'
import { useDeliveryRoute, useTransition } from './api'

/** Today's deliveries, numbered, with one tap to call and one to mark as delivered. */
export function RoutePage() {
  const route = useDeliveryRoute()
  const transition = useTransition()
  const orders = route.data?.orders ?? []
  const ready = orders.filter((o) => o.status === 'ready').length

  return (
    <ButcherPage>
      <div>
        <h1 className="font-display text-[32px] font-bold">Tournée</h1>
        <div className="text-lg text-muted">
          {orders.length === 0 ? "Aucune livraison aujourd'hui" : `${orders.length} livraison${orders.length > 1 ? 's' : ''} aujourd'hui`}
          {ready < orders.length && ` · ${ready} prête${ready > 1 ? 's' : ''}`}
        </div>
      </div>

      {route.data?.maps_url && (
        <a
          href={route.data.maps_url}
          target="_blank"
          rel="noreferrer"
          className="flex h-16 items-center justify-center rounded-[18px] bg-ink text-lg font-bold text-white no-underline hover:text-white"
        >
          Ouvrir l'itinéraire
        </a>
      )}
      {route.isError && <FormError message={route.error.message} />}
      <FormError message={transition.error?.message} />

      <ol className="grid items-start gap-3 md:grid-cols-2">
        {orders.map((order, index) => {
          const cash = order.customer.client_type !== 'restaurant'
          const isReady = order.status === 'ready'
          return (
            <li key={order.id} className="flex flex-col gap-3 rounded-[20px] bg-white p-4" aria-label={`Livraison ${index + 1} : ${order.customer.name}`}>
              <div className="flex items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-ochre font-display text-xl font-extrabold text-ink">
                  {index + 1}
                </span>
                <div>
                  <div className="text-xl font-bold">{order.customer.name}</div>
                  <div className="text-lg text-muted">
                    {order.delivery_address} · {orderSummary(order)}
                    {cash ? ` · espèces ${formatCents(order.total_cents)}` : ''}
                  </div>
                  {!isReady && <div className="text-lg font-semibold text-[#7A4E0B]">Pas encore prête</div>}
                </div>
              </div>
              <div className="flex gap-2">
                <a
                  href={`tel:${order.customer.phone}`}
                  className="flex h-14 flex-1 items-center justify-center rounded-2xl border-2 border-line text-lg font-semibold text-ink no-underline"
                >
                  Appeler
                </a>
                <button
                  type="button"
                  disabled={transition.isPending}
                  onClick={() => transition.mutate({ orderId: order.id, event: isReady ? 'deliver' : 'mark_ready' })}
                  className={`h-14 flex-[2] rounded-2xl text-lg font-bold text-white disabled:opacity-50 ${isReady ? 'bg-success' : 'bg-[#7A4E0B]'}`}
                >
                  {isReady ? (cash ? 'Livrée et payée' : 'Livrée') : 'Prête'}
                </button>
              </div>
            </li>
          )
        })}
      </ol>
    </ButcherPage>
  )
}
