import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Settlement } from '../../api/types'
import { FormError } from '../../components/FormError'
import { PdfButton } from '../../components/PdfButton'
import { ButcherPage } from '../../layouts/ButcherLayout'
import { formatCents } from '../../lib/money'
import { usePaySettlement, useSettlements } from './api'
import { ConfirmButton } from './ConfirmButton'

const weekFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' })
const paidFormat = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })

function isCurrentWeek(weekStart: string) {
  const monday = new Date()
  monday.setHours(0, 0, 0, 0)
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  return new Date(`${weekStart}T00:00:00`).getTime() >= monday.getTime()
}

/** What the restaurants owe; "Encaissé" when they pay cash at the weekend. */
export function MoneyPage() {
  const [history, setHistory] = useState(false)
  const settlements = useSettlements(history)
  const pay = usePaySettlement()
  const data = settlements.data

  return (
    <ButcherPage>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-[32px] font-bold">Argent</h1>
        <Link to="/boucher/argent/stats" className="flex h-12 items-center text-lg font-semibold text-brand no-underline">
          Statistiques →
        </Link>
      </div>
      <section className="rounded-[20px] bg-ink p-5 text-sand" aria-label="Total dû">
        <div className="text-lg text-[#CFC3B5]">Les restaurants vous doivent</div>
        <div className="font-display text-[40px] leading-tight font-extrabold">{data ? formatCents(data.total_cents) : '…'}</div>
        <div className="text-lg text-[#CFC3B5]">
          {data ? `${data.restaurants_count} restaurant${data.restaurants_count > 1 ? 's' : ''}` : ''}
        </div>
      </section>

      {settlements.isError && <FormError message={settlements.error.message} />}
      <FormError message={pay.error?.message} />

      {data && data.open.length > 0 && <h2 className="text-lg font-bold">À encaisser ce week-end</h2>}
      <div className="grid gap-3 lg:grid-cols-2">
      {data?.open.map((s) => (
        <div key={s.id} className="flex items-center gap-3 rounded-[18px] bg-white p-4">
          <div className="flex-1">
            <div className="text-xl font-bold">{s.customer.name}</div>
            <div className="text-lg text-muted">
              {s.orders_count} livraison{s.orders_count > 1 ? 's' : ''} · {formatCents(s.amount_cents)}
              {!isCurrentWeek(s.week_start) && (
                <span className="font-semibold text-brand"> · semaine du {weekFormat.format(new Date(`${s.week_start}T00:00:00`))}</span>
              )}
            </div>
            <StatementButton settlement={s} />
          </div>
          <div className="w-36">
            <ConfirmButton
              label="Encaissé"
              confirmLabel={`Oui, ${formatCents(s.amount_cents)}`}
              disabled={pay.isPending}
              onConfirm={() => pay.mutate(s.id)}
            />
          </div>
        </div>
      ))}
      </div>
      {data && data.open.length === 0 && (
        <p className="rounded-2xl bg-white p-5 text-center text-lg text-muted">Aucun restaurant ne vous doit d'argent.</p>
      )}

      {data && data.paid.length > 0 && <h2 className="text-lg font-bold">Déjà encaissé</h2>}
      <div className="grid gap-3 lg:grid-cols-2">
      {data?.paid.map((s) => (
        <div key={s.id} className="flex items-center gap-3 rounded-[18px] bg-white/60 p-4">
          <span className="flex size-10 items-center justify-center rounded-full bg-[#DCEBE2] text-success" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M5 12l5 5 9-10" />
            </svg>
          </span>
          <div className="flex-1">
            <div className="text-lg font-bold">{s.customer.name}</div>
            <div className="text-lg text-muted">
              {formatCents(s.amount_cents)} · payé {s.paid_at ? paidFormat.format(new Date(s.paid_at)) : ''}
            </div>
            <StatementButton settlement={s} />
          </div>
        </div>
      ))}
      </div>
      {!history && (
        <button type="button" onClick={() => setHistory(true)} className="h-12 text-lg font-semibold text-brand">
          Voir les semaines passées
        </button>
      )}
    </ButcherPage>
  )
}

function StatementButton({ settlement }: { settlement: Settlement }) {
  return (
    <PdfButton
      path={`/settlements/${settlement.id}/statement`}
      filename={`releve-${settlement.week_start}.pdf`}
      label="Relevé PDF"
      ariaLabel={`Relevé PDF de ${settlement.customer.name}`}
      className="h-12 text-lg text-brand"
    />
  )
}
