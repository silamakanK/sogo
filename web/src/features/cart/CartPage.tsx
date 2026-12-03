import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Fulfillment } from '../../api/types'
import { Button } from '../../components/Button'
import { FormError } from '../../components/FormError'
import { BackIcon } from '../../components/icons'
import { QuantityStepper } from '../../components/QuantityStepper'
import { formatCents } from '../../lib/money'
import { useAuth } from '../auth/AuthContext'
import { useProducts } from '../catalog/api'
import { MeatImage } from '../catalog/MeatImage'
import { useCreateOrder, type OrderInput } from '../orders/api'
import { useCart } from './CartContext'
import { cartRows, cartTotals, countLabel, type CartRow } from './summary'
import { upcomingSlots } from './slots'

export function CartPage() {
  const { user } = useAuth()
  const { lines, add, remove, clear } = useCart()
  const products = useProducts()
  const navigate = useNavigate()
  const createOrder = useCreateOrder()
  const [slots] = useState(() => upcomingSlots())

  const [fulfillment, setFulfillment] = useState<Fulfillment>(user?.client_type === 'restaurant' ? 'delivery' : 'pickup')
  const [address, setAddress] = useState(user?.address ?? '')
  const [slot, setSlot] = useState(slots[0].value)
  const [formError, setFormError] = useState<string | null>(null)

  const rows = cartRows(lines, products.data)
  const totals = cartTotals(rows)
  const unavailable = rows.filter((row) => !row.available)

  function submit() {
    setFormError(null)
    if (fulfillment === 'delivery' && !address.trim()) {
      setFormError('Indiquez l’adresse de livraison')
      return
    }
    const order: OrderInput = {
      fulfillment,
      delivery_address: fulfillment === 'delivery' ? address.trim() : undefined,
      requested_for: slot,
      items: rows.map((row) =>
        row.format ? { bag_format_id: row.format.id, quantity: row.quantity } : { product_id: row.product.id, quantity: row.quantity },
      ),
    }
    createOrder.mutate(order, {
      onSuccess: (orders) => {
        clear()
        navigate('/commandes', { state: { placed: orders.map((o) => o.id) } })
      },
    })
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col gap-4 px-5 pt-[max(env(safe-area-inset-top),20px)] pb-7 md:max-w-2xl md:pt-10">
      <div className="flex items-center gap-3">
        <Link to="/" aria-label="Retour au catalogue" className="flex size-11 items-center justify-center rounded-xl bg-white text-ink">
          <BackIcon />
        </Link>
        <h1 className="font-display text-[26px] font-bold">Mon panier</h1>
      </div>

      {products.isPending && <p className="py-10 text-center text-muted">Chargement…</p>}

      {products.isSuccess && rows.length === 0 && (
        <div className="flex flex-col items-center gap-4 py-16 text-center">
          <p className="text-lg text-muted">Votre panier est vide.</p>
          <Link to="/" className="font-semibold">Voir le catalogue</Link>
        </div>
      )}

      {rows.length > 0 && (
        <>
          <ul className="rounded-2xl bg-white px-4 py-1" aria-label="Articles du panier">
            {rows.map((row, index) => (
              <CartLine
                key={row.key}
                row={row}
                last={index === rows.length - 1}
                onAdd={() => add(row.key)}
                onRemove={() => remove(row.key)}
              />
            ))}
          </ul>
          {unavailable.length > 0 && (
            <FormError message="Certains articles ne sont plus disponibles : retirez-les pour commander." />
          )}

          <h2 className="text-[15px] font-semibold">Comment récupérer la commande ?</h2>
          <div className="flex gap-2.5" role="radiogroup" aria-label="Mode de récupération">
            {(
              [
                ['delivery', 'Livraison'],
                ['pickup', 'Je passe la chercher'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={fulfillment === value}
                onClick={() => setFulfillment(value)}
                className={`h-[72px] flex-1 rounded-[14px] text-[15px] text-ink ${
                  fulfillment === value ? 'border-2 border-brand bg-[#FBEDEA] font-semibold' : 'border border-line bg-white font-medium'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {fulfillment === 'delivery' && (
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Adresse de livraison
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                autoComplete="street-address"
                className="h-[50px] rounded-xl border border-line bg-white px-3.5 text-base font-normal outline-none focus:border-brand"
              />
            </label>
          )}

          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Pour quand ?
            <select
              value={slot}
              onChange={(e) => setSlot(e.target.value)}
              className="h-[50px] rounded-xl border border-line bg-white px-3 text-base font-normal outline-none focus:border-brand"
            >
              {slots.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          <div className="mt-auto flex items-baseline justify-between pt-2">
            <span className="text-sm text-muted">
              Total · {countLabel(totals)}
              <br />
              {user?.client_type === 'restaurant' ? 'Ajouté à votre solde de la semaine' : 'Paiement en espèces à la remise'}
            </span>
            <span className="font-display text-[26px] font-extrabold">{formatCents(totals.cents)}</span>
          </div>
          {totals.animals > 0 && (
            <p className="text-sm text-muted">
              Les bêtes entières sont commandées au fournisseur : le boucher vous confirme la date.
            </p>
          )}
          <FormError message={formError ?? createOrder.error?.message} />
          <Button
            type="button"
            onClick={submit}
            disabled={createOrder.isPending || unavailable.length > 0}
            className="h-[58px] rounded-2xl"
          >
            {createOrder.isPending ? 'Envoi…' : 'Valider la commande'}
          </Button>
        </>
      )}
    </main>
  )
}

function CartLine({ row, last, onAdd, onRemove }: { row: CartRow; last: boolean; onAdd: () => void; onRemove: () => void }) {
  const detail = row.format ? `Sac de ${row.format.weight_kg} kg` : 'Bête entière'
  const name = row.format ? `${row.product.name} ${row.format.weight_kg} kg` : row.product.name
  return (
    <li className={`flex items-center gap-3 py-3 ${last ? '' : 'border-b border-[#EFE6D9]'}`}>
      <MeatImage product={row.product} size={40} className="rounded-lg" />
      <div className="min-w-0 flex-1">
        <div className="font-semibold">{row.product.name}</div>
        <div className={`text-[13px] ${row.available ? 'text-muted' : 'font-medium text-brand'}`}>
          {detail} · {row.available ? formatCents(row.unitPriceCents) : 'Indisponible'}
        </div>
      </div>
      <QuantityStepper
        quantity={row.quantity}
        name={name}
        unit={row.format ? 'sac' : 'bête'}
        canAdd={row.available}
        onAdd={onAdd}
        onRemove={onRemove}
      />
    </li>
  )
}
