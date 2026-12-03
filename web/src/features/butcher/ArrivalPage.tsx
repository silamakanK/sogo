import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { FormError } from '../../components/FormError'
import { BackIcon } from '../../components/icons'
import { QuantityStepper } from '../../components/QuantityStepper'
import { ButcherPage } from '../../layouts/ButcherLayout'
import { useArrival, useStock } from './api'

/** "+ Arrivage reçu": the butcher taps + on each format received, then saves once. */
export function ArrivalPage() {
  const stock = useStock()
  const arrival = useArrival()
  const navigate = useNavigate()
  const [received, setReceived] = useState<Record<number, number>>({})
  const total = Object.values(received).reduce((sum, n) => sum + n, 0)
  const products = stock.data?.filter((p) => p.sale_type === 'stock' && p.active) ?? []

  const change = (id: number, delta: number) =>
    setReceived((current) => {
      const next = { ...current, [id]: Math.max(0, (current[id] ?? 0) + delta) }
      if (next[id] === 0) delete next[id]
      return next
    })

  function save() {
    const items = Object.entries(received).map(([id, quantity]) => ({ bag_format_id: Number(id), quantity }))
    arrival.mutate(items, { onSuccess: (data) => navigate('/boucher/stock', { state: { arrived: data.bags } }) })
  }

  return (
    <ButcherPage>
      <div className="flex items-center gap-3">
        <Link to="/boucher/stock" aria-label="Retour au stock" className="flex size-12 items-center justify-center rounded-xl bg-white text-ink">
          <BackIcon />
        </Link>
        <h1 className="font-display text-[28px] font-bold">Arrivage reçu</h1>
      </div>
      <p className="text-lg text-muted">Touchez + pour chaque sac reçu.</p>

      {stock.isPending && <p className="py-10 text-center text-muted">Chargement…</p>}
      <div className="grid items-start gap-4 md:grid-cols-2">
      {products.map((product) => (
        <section key={product.id} aria-label={product.name} className="flex flex-col gap-2 rounded-[18px] bg-white p-4">
          <h2 className="text-lg font-bold">{product.name}</h2>
          {product.bag_formats.map((format) => (
            <div key={format.id} className="flex items-center justify-between gap-3">
              <span className="text-lg">
                Sac de <b>{format.weight_kg} kg</b>
                <span className="text-lg text-muted"> · {format.stock_quantity} en stock</span>
              </span>
              <QuantityStepper
                quantity={received[format.id] ?? 0}
                name={`${product.name} ${format.weight_kg} kg`}
                unit="sac"
                onAdd={() => change(format.id, 1)}
                onRemove={() => change(format.id, -1)}
              />
            </div>
          ))}
        </section>
      ))}
      </div>

      <div className="sticky bottom-24 lg:bottom-4 flex flex-col gap-2 bg-sand pt-2">
        <FormError message={arrival.error?.message} />
        <Button onClick={save} disabled={total === 0 || arrival.isPending} className="h-16 text-lg">
          {total === 0 ? 'Aucun sac ajouté' : `Enregistrer ${total} sac${total > 1 ? 's' : ''}`}
        </Button>
      </div>
    </ButcherPage>
  )
}
