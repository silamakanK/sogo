import type { BagFormat, Product } from '../../api/types'
import { QuantityStepper } from '../../components/QuantityStepper'
import { formatCents } from '../../lib/money'
import { bagKey, useCart } from '../cart/CartContext'
import { MeatImage } from './MeatImage'

function stockHint(product: Product): { text: string; tone: string } {
  const available = product.bag_formats.filter((f) => f.available)
  if (available.length === 0) return { text: 'Rupture de stock', tone: 'text-brand' }
  const low = available.find((f) => f.remaining !== null)
  if (low) {
    const n = low.remaining!
    return { text: `Plus que ${n} sac${n > 1 ? 's' : ''} de ${low.weight_kg} kg`, tone: 'text-brand' }
  }
  return { text: 'En stock', tone: 'text-success' }
}

export function ProductCard({ product }: { product: Product }) {
  const { lines, add, remove } = useCart()
  const hint = stockHint(product)
  const inCart = product.bag_formats.filter((f) => (lines[bagKey(f.id)] ?? 0) > 0)

  return (
    <article className="flex flex-col gap-2.5 rounded-2xl bg-white p-3.5">
      <div className="flex items-center gap-3">
        <MeatImage product={product} size={72} className="rounded-xl" />
        <div className="flex-1">
          <h2 className="text-base font-semibold">{product.name}</h2>
          <p className={`text-[13px] font-medium ${hint.tone}`}>{hint.text}</p>
        </div>
      </div>
      <div className="flex gap-2">
        {product.bag_formats.map((format) => (
          <FormatButton key={format.id} product={product} format={format} />
        ))}
      </div>
      {inCart.length > 0 && (
        <ul className="flex flex-col border-t border-[#EFE6D9]" aria-label={`${product.name} dans le panier`}>
          {inCart.map((format) => {
            const name = `${product.name} ${format.weight_kg} kg`
            return (
              <li key={format.id} className="flex items-center justify-between gap-3 pt-2.5">
                <span className="text-[15px]">
                  Sac de <b>{format.weight_kg} kg</b>
                </span>
                <QuantityStepper
                  quantity={lines[bagKey(format.id)]!}
                  name={name}
                  unit="sac"
                  onAdd={() => add(bagKey(format.id))}
                  onRemove={() => remove(bagKey(format.id))}
                />
              </li>
            )
          })}
        </ul>
      )}
    </article>
  )
}

function FormatButton({ product, format }: { product: Product; format: BagFormat }) {
  const { lines, add } = useCart()
  const inCart = lines[bagKey(format.id)] ?? 0

  if (!format.available) {
    return (
      <button
        type="button"
        disabled
        className="min-h-[52px] flex-1 rounded-xl border border-dashed border-line text-[13px] text-[#6B5E55]"
      >
        <b>{format.weight_kg} kg</b>
        <br />
        Indisponible
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={() => add(bagKey(format.id))}
      aria-label={`Ajouter un sac de ${format.weight_kg} kg de ${product.name}, ${formatCents(format.price_cents)}${
        inCart ? `, ${inCart} dans le panier` : ''
      }`}
      className={`relative min-h-[52px] flex-1 rounded-xl text-[13px] text-ink transition-colors ${
        inCart ? 'border-2 border-brand bg-[#FBEDEA]' : 'border border-line bg-[#FBF7F1] hover:border-brand'
      }`}
    >
      <b>{format.weight_kg} kg</b>
      <br />
      {formatCents(format.price_cents)}
      {inCart > 0 && (
        <span className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white">
          {inCart}
        </span>
      )}
    </button>
  )
}
