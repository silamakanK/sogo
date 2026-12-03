import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { ButcherStats, StatsPeriod } from '../../api/types'
import { FormError } from '../../components/FormError'
import { Segmented } from '../../components/Segmented'
import { ButcherPage } from '../../layouts/ButcherLayout'
import { formatCents } from '../../lib/money'
import { useStats } from './api'

const PERIODS: { value: StatsPeriod; label: string }[] = [
  { value: 'week', label: 'Semaine' },
  { value: 'month', label: 'Mois' },
  { value: 'year', label: 'Année' },
]
const PREVIOUS: Record<StatsPeriod, string> = { week: 'la semaine dernière', month: 'le mois dernier', year: "l'an dernier" }
const COMPARED_TO: Record<StatsPeriod, string> = { week: 'à la semaine dernière', month: 'au mois dernier', year: "à l'an dernier" }
// Validated pair (dataviz validator, white surface): brand red + deep ochre.
const RESTAURANT_COLOR = '#8E2A1C'
const INDIVIDUAL_COLOR = '#C28A2C'

const dayFormat = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
const monthFormat = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' })
const rangeFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' })

// French writes the first day of the month "1er".
function dayMonth(value: Date) {
  return rangeFormat.format(value).replace(/^1 /, '1er ')
}

function date(value: string) {
  return new Date(`${value}T00:00:00`)
}

/** Sales of the week, month or year: completed orders only (delivered or picked up). */
export function StatsPage() {
  const [period, setPeriod] = useState<StatsPeriod>('month')
  const stats = useStats(period)
  const data = stats.data

  return (
    <ButcherPage>
      <Link to="/boucher/argent" className="text-lg font-semibold text-brand no-underline">
        ← Argent
      </Link>
      <h1 className="font-display text-[32px] font-bold">Statistiques</h1>
      <Segmented label="Période" options={PERIODS} value={period} onChange={setPeriod} />
      {stats.isError && <FormError message={stats.error.message} />}
      {data && <StatsBody data={data} />}
    </ButcherPage>
  )
}

function StatsBody({ data }: { data: ButcherStats }) {
  const range =
    data.period === 'year' ? String(date(data.from).getFullYear()) : `du ${dayMonth(date(data.from))} au ${dayMonth(date(data.to))}`

  return (
    <>
      <section className="rounded-[20px] bg-ink p-5 text-sand" aria-label="Chiffre d'affaires">
        <div className="text-lg text-[#CFC3B5]">Chiffre d'affaires {range}</div>
        <div className="font-display text-[40px] leading-tight font-extrabold">{formatCents(data.revenue_cents)}</div>
        <Evolution current={data.revenue_cents} previous={data.previous_revenue_cents} period={data.period} />
      </section>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label="Commandes" value={String(data.orders_count)} />
        <Tile label="Panier moyen" value={formatCents(data.average_basket_cents)} />
        <Tile label="Sacs vendus" value={String(data.bags_sold)} />
        <Tile label="Bêtes entières" value={String(data.whole_animals)} />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <RevenueChart data={data} />
        <ClientSplit data={data} />
      </div>
      <div className="grid items-start gap-4 md:grid-cols-2">
      <Ranking
        title="Produits les plus vendus"
        rows={data.top_products.map((p) => ({ key: p.name, name: p.name, detail: `${p.quantity} vendu${p.quantity > 1 ? 's' : ''}`, cents: p.revenue_cents }))}
      />
      <Ranking
        title="Meilleurs clients"
        rows={data.top_customers.map((c) => ({
          key: String(c.id),
          name: c.name,
          detail: `${c.client_type === 'restaurant' ? 'Restaurant' : 'Particulier'} · ${c.orders_count} commande${c.orders_count > 1 ? 's' : ''}`,
          cents: c.revenue_cents,
        }))}
      />
      </div>

      <p className="rounded-2xl bg-white p-4 text-lg">
        Encore dû par les restaurants : <strong>{formatCents(data.unpaid_cents)}</strong>
        {data.cancelled_count > 0 && (
          <>
            <br />
            <span className="text-muted">
              {data.cancelled_count} commande{data.cancelled_count > 1 ? 's' : ''} annulée{data.cancelled_count > 1 ? 's' : ''} ou refusée
              {data.cancelled_count > 1 ? 's' : ''} sur la période
            </span>
          </>
        )}
      </p>
    </>
  )
}

function Evolution({ current, previous, period }: { current: number; previous: number; period: StatsPeriod }) {
  if (previous === 0) return <div className="text-lg text-[#CFC3B5]">Rien de vendu {PREVIOUS[period]}</div>
  const change = Math.round(((current - previous) / previous) * 100)
  const sign = change > 0 ? '+' : ''
  return (
    <div className="text-lg text-[#CFC3B5]">
      <span className="font-bold text-sand">
        {sign}
        {change} %
      </span>{' '}
      par rapport {COMPARED_TO[period]} ({formatCents(previous)})
    </div>
  )
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[18px] bg-white p-4">
      <div className="text-lg text-muted">{label}</div>
      <div className="font-display text-[26px] font-bold">{value}</div>
    </div>
  )
}

/** One bar per day (or month). Tap a bar to read its amount; a table gives the same figures to screen readers. */
function RevenueChart({ data }: { data: ButcherStats }) {
  const [selected, setSelected] = useState<number | null>(null)
  const max = Math.max(...data.series.map((point) => point.revenue_cents), 1)
  const describe = (point: ButcherStats['series'][number]) =>
    data.period === 'year' ? monthFormat.format(date(point.date)) : dayFormat.format(date(point.date)).replace(/ 1 /, ' 1er ')
  const shown = selected === null ? null : data.series[selected]
  const labelEvery = data.series.length > 12 ? 5 : 1

  return (
    <section className="flex flex-col gap-3 rounded-[20px] bg-white p-4" aria-labelledby="revenue-chart-title">
      <h2 id="revenue-chart-title" className="text-xl font-bold">
        Ventes {data.period === 'year' ? 'par mois' : 'par jour'}
      </h2>
      <p className="min-h-7 text-lg" aria-live="polite">
        {shown ? (
          <>
            <span className="text-muted">{describe(shown)} : </span>
            <strong>{formatCents(shown.revenue_cents)}</strong>
          </>
        ) : (
          <span className="text-muted">Touchez une barre pour voir le montant</span>
        )}
      </p>
      <div className="relative flex h-40 items-end gap-[2px] border-b border-[#E2D6C6]" aria-hidden="true">
        {data.series.map((point, index) => (
          <button
            key={point.date}
            type="button"
            tabIndex={-1}
            onClick={() => setSelected(index === selected ? null : index)}
            onMouseEnter={() => setSelected(index)}
            className="group flex h-full flex-1 items-end"
          >
            <span
              className={`w-full rounded-t-[4px] transition-colors ${index === selected ? 'bg-ink' : 'bg-brand group-hover:bg-ink'}`}
              style={{ height: point.revenue_cents > 0 ? `${Math.max((point.revenue_cents / max) * 100, 2)}%` : '0' }}
            />
          </button>
        ))}
      </div>
      <div className="flex gap-[2px] text-sm text-muted" aria-hidden="true">
        {data.series.map((point, index) => (
          <span key={point.date} className="flex-1 text-center">
            {index % labelEvery === 0 || index === data.series.length - 1 ? point.label : ''}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Ventes {data.period === 'year' ? 'par mois' : 'par jour'}</caption>
        <tbody>
          {data.series.map((point) => (
            <tr key={point.date}>
              <th scope="row">{describe(point)}</th>
              <td>{formatCents(point.revenue_cents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

/** Restaurants vs individuals: one stacked bar, a legend with the amounts. */
function ClientSplit({ data }: { data: ButcherStats }) {
  const restaurant = data.by_client_type.restaurant
  const individual = data.by_client_type.individual
  const total = restaurant.revenue_cents + individual.revenue_cents
  const share = (cents: number) => (total === 0 ? 0 : Math.round((cents / total) * 100))
  const rows = [
    { label: 'Restaurants', color: RESTAURANT_COLOR, ...restaurant },
    { label: 'Particuliers', color: INDIVIDUAL_COLOR, ...individual },
  ]

  return (
    <section className="flex flex-col gap-3 rounded-[20px] bg-white p-4" aria-labelledby="split-title">
      <h2 id="split-title" className="text-xl font-bold">
        Restaurants et particuliers
      </h2>
      {total > 0 && (
        <div className="flex h-5 gap-[2px] overflow-hidden rounded-[4px]" aria-hidden="true">
          {rows
            .filter((row) => row.revenue_cents > 0)
            .map((row) => (
              <span key={row.label} style={{ width: `${share(row.revenue_cents)}%`, backgroundColor: row.color }} />
            ))}
        </div>
      )}
      <ul className="flex flex-col gap-2">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center gap-3 text-lg">
            <span className="size-4 shrink-0 rounded-[4px]" style={{ backgroundColor: row.color }} aria-hidden="true" />
            <span className="flex-1">
              <span className="block">{row.label}</span>
              <span className="block text-muted">
                {row.orders_count} commande{row.orders_count > 1 ? 's' : ''}
              </span>
            </span>
            <span className="font-semibold">
              {formatCents(row.revenue_cents)} ({share(row.revenue_cents)} %)
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Ranking({ title, rows }: { title: string; rows: { key: string; name: string; detail: string; cents: number }[] }) {
  return (
    <section className="flex flex-col gap-2 rounded-[20px] bg-white p-4">
      <h2 className="text-xl font-bold">{title}</h2>
      {rows.length === 0 && <p className="text-lg text-muted">Pas encore de vente sur la période.</p>}
      <ol className="flex flex-col">
        {rows.map((row, index) => (
          <li key={row.key} className={`flex items-center gap-3 py-2 ${index < rows.length - 1 ? 'border-b border-[#EFE6D9]' : ''}`}>
            <span className="w-6 text-lg font-bold text-muted">{index + 1}</span>
            <span className="flex-1">
              <span className="block text-lg font-semibold">{row.name}</span>
              <span className="block text-lg text-muted">{row.detail}</span>
            </span>
            <span className="text-lg font-semibold">{formatCents(row.cents)}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
