import { useState } from 'react'
import type { Product } from '../../api/types'
import { QuantityStepper } from '../../components/QuantityStepper'
import { formatCents } from '../../lib/money'
import { animalKey, useCart } from '../cart/CartContext'
import { MeatImage } from './MeatImage'

/** Whole lamb / sheep: no stock, the butcher orders them from the supplier. */
export function OnOrderCard({ products }: { products: Product[] }) {
  const { lines, add, remove } = useCart()
  const anyInCart = products.some((p) => (lines[animalKey(p.id)] ?? 0) > 0)
  const [open, setOpen] = useState(false)
  const expanded = open || anyInCart
  const cheapest = Math.min(...products.map((p) => p.unit_price_cents ?? 0))
  const title = products.length === 1 ? products[0].name : 'Agneau ou mouton entier'

  return (
    <article className="flex flex-col gap-3 rounded-2xl bg-ink p-4 text-sand">
      <div className="flex items-center gap-3">
        <MeatImage product={products[0]} size={72} className="rounded-xl" />
        <div className="flex-1">
          <div className="text-[11px] font-semibold tracking-[1px] text-ochre">SUR COMMANDE</div>
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="text-[13px] text-[#CFC3B5]">
            {products.length > 1 ? 'dès ' : ''}
            {formatCents(cheapest)} la bête · préparé et mis en sac
          </p>
        </div>
        {!expanded && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="h-11 rounded-xl bg-ochre px-3.5 text-sm font-semibold text-ink"
          >
            Demander
          </button>
        )}
      </div>
      {expanded && (
        <ul className="flex flex-col gap-2">
          {products.map((product) => {
            const key = animalKey(product.id)
            const inCart = lines[key] ?? 0
            const price = formatCents(product.unit_price_cents ?? 0)
            return (
              <li key={product.id} className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-[#3A302A] px-4 py-1.5">
                <span className="text-[15px]">
                  <span className="font-semibold">{product.name}</span>
                  <br />
                  <span className="text-[13px] text-[#CFC3B5]">{price}</span>
                </span>
                {inCart > 0 ? (
                  <QuantityStepper
                    quantity={inCart}
                    name={product.name}
                    unit="bête"
                    tone="dark"
                    onAdd={() => add(key)}
                    onRemove={() => remove(key)}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => add(key)}
                    aria-label={`Ajouter une bête : ${product.name}`}
                    className="h-11 rounded-xl bg-ochre px-3.5 text-sm font-semibold text-ink"
                  >
                    Ajouter
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </article>
  )
}
