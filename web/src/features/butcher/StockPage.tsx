import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import type { ButcherBagFormat, ButcherProduct } from '../../api/types'
import { Button } from '../../components/Button'
import { FormError } from '../../components/FormError'
import { ButcherPage } from '../../layouts/ButcherLayout'
import { useAdjustment, useStock } from './api'

export function StockPage() {
  const stock = useStock()
  const location = useLocation()
  const arrived = (location.state as { arrived?: number } | null)?.arrived
  const [editing, setEditing] = useState<{ product: ButcherProduct; format: ButcherBagFormat } | null>(null)
  const products = stock.data?.filter((p) => p.sale_type === 'stock' && p.active) ?? []

  return (
    <ButcherPage>
      <h1 className="font-display text-[32px] font-bold">Stock</h1>
      <Link
        to="/boucher/stock/arrivage"
        className="flex h-16 items-center justify-center rounded-[18px] bg-brand text-lg font-bold text-white no-underline hover:bg-brand-dark hover:text-white"
      >
        + Arrivage reçu
      </Link>
      {arrived ? (
        <p role="status" className="rounded-2xl bg-[#DCEBE2] px-4 py-3 text-lg font-semibold text-success">
          Arrivage enregistré : {arrived} sac{arrived > 1 ? 's' : ''} ajouté{arrived > 1 ? 's' : ''}.
        </p>
      ) : null}

      {stock.isPending && <p className="py-10 text-center text-muted">Chargement…</p>}
      {stock.isError && <FormError message={stock.error.message} />}

      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
      {products.map((product) => {
        const low = product.bag_formats.some((f) => f.below_threshold)
        return (
          <section
            key={product.id}
            aria-label={product.name}
            className={`flex flex-col gap-3 rounded-[18px] bg-white p-4 ${low ? 'border-2 border-brand' : ''}`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{product.name}</h2>
              {low && <span className="text-lg font-bold text-brand">Stock bas</span>}
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              {product.bag_formats.map((format) => (
                <button
                  key={format.id}
                  type="button"
                  onClick={() => setEditing({ product, format })}
                  aria-label={`${format.stock_quantity} sacs de ${format.weight_kg} kg, corriger`}
                  className={`rounded-xl py-2.5 ${format.below_threshold ? 'bg-[#FBEDEA]' : 'bg-[#EDF3EF]'}`}
                >
                  <div className={`text-2xl font-extrabold ${format.below_threshold ? 'text-brand' : 'text-success'}`}>
                    {format.stock_quantity}
                  </div>
                  <div className="text-lg text-muted">sacs {format.weight_kg} kg</div>
                </button>
              ))}
            </div>
          </section>
        )
      })}
      </div>
      <p className="text-center text-lg text-muted">
        Le stock baisse tout seul quand vous validez une commande. Touchez un chiffre pour le corriger.
      </p>

      {editing && <CorrectionSheet {...editing} onClose={() => setEditing(null)} />}
    </ButcherPage>
  )
}

function CorrectionSheet({ product, format, onClose }: { product: ButcherProduct; format: ButcherBagFormat; onClose: () => void }) {
  const [counted, setCounted] = useState(format.stock_quantity)
  const adjust = useAdjustment()

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/40 md:items-center md:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Corriger le stock"
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-[480px] flex-col gap-4 rounded-t-3xl bg-sand p-6 pb-10 md:rounded-3xl md:pb-6"
      >
        <h2 className="font-display text-2xl font-bold">
          {product.name} {format.weight_kg} kg
        </h2>
        <p className="text-lg text-muted">Combien de sacs avez-vous vraiment ?</p>
        <div className="flex items-center justify-center gap-6">
          <button
            type="button"
            aria-label="Un sac de moins"
            onClick={() => setCounted((n) => Math.max(0, n - 1))}
            className="size-16 rounded-2xl border-2 border-line bg-white text-3xl font-bold"
          >
            −
          </button>
          <span className="w-16 text-center font-display text-5xl font-extrabold" aria-live="polite" aria-label="Sacs comptés">
            {counted}
          </span>
          <button
            type="button"
            aria-label="Un sac de plus"
            onClick={() => setCounted((n) => n + 1)}
            className="size-16 rounded-2xl bg-brand text-3xl font-bold text-white"
          >
            +
          </button>
        </div>
        <FormError message={adjust.error?.message} />
        <Button
          disabled={adjust.isPending || counted === format.stock_quantity}
          onClick={() => adjust.mutate({ bagFormatId: format.id, counted }, { onSuccess: onClose })}
          className="h-16 text-lg"
        >
          Corriger à {counted} sac{counted > 1 ? 's' : ''}
        </Button>
        <Button variant="ghost" onClick={onClose} className="h-14 text-lg">
          Fermer
        </Button>
      </div>
    </div>
  )
}
