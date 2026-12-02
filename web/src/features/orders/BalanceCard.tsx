import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { Balance } from '../../api/types'
import { formatCents } from '../../lib/money'
import { PdfButton } from '../../components/PdfButton'
import { orderSummary } from './status'

const shortDate = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' })

/** Restaurants pay their deliveries in cash at the weekend: this is what they owe so far. */
export function BalanceCard() {
  const [open, setOpen] = useState(false)
  const balance = useQuery({ queryKey: ['balance'], queryFn: () => api<Balance>('/me/balance') })
  if (!balance.data) return null
  const orders = balance.data.settlements.flatMap((s) => s.orders)

  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-ink p-4 text-sand" aria-label="Solde de la semaine">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[13px] text-[#CFC3B5]">Solde de la semaine</div>
          <div className="font-display text-[26px] font-extrabold">{formatCents(balance.data.amount_cents)}</div>
          <div className="text-xs text-[#CFC3B5]">
            {balance.data.amount_cents > 0 ? 'À régler ce week-end' : 'Rien à régler pour le moment'}
          </div>
        </div>
        {orders.length > 0 && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="h-11 px-1 text-sm font-semibold text-ochre"
          >
            {open ? 'Masquer' : 'Voir le relevé'}
          </button>
        )}
      </div>
      {open && (
        <ul className="flex flex-col gap-1 border-t border-[#3A302A] pt-3 text-[14px]">
          {orders.map((order) => (
            <li key={order.id} className="flex justify-between gap-3">
              <span>
                n° {order.id} · {orderSummary(order)} · {shortDate.format(new Date(order.requested_for ?? order.created_at))}
              </span>
              <span className="font-semibold">{formatCents(order.total_cents)}</span>
            </li>
          ))}
        </ul>
      )}
      {open &&
        balance.data.settlements.map((settlement) => (
          <PdfButton
            key={settlement.id}
            path={`/settlements/${settlement.id}/statement`}
            filename={`releve-${settlement.week_start}.pdf`}
            label={`Télécharger le relevé de la semaine du ${shortDate.format(new Date(`${settlement.week_start}T00:00:00`))} (PDF)`}
            className="h-11 self-start text-sm text-ochre"
          />
        ))}
    </section>
  )
}
