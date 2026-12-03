import { useEffect, useMemo, useRef, useState } from 'react'
import { FormError } from '../../components/FormError'
import { QuantityStepper } from '../../components/QuantityStepper'
import { CloseIcon } from '../../components/icons/nav'
import { formatCents } from '../../lib/money'
import { useStock } from '../butcher/api'
import { upcomingSlots } from '../cart/slots'
import { useProposeOrder } from './api'

interface Row {
  key: string
  label: string
  max: number
  cents: number
  item: { bag_format_id: number } | { product_id: number }
}

/** The butcher prepares an order for this client; it appears as a card the client confirms. */
export function ProposeOrderSheet({ conversationId, clientAddress, onClose }: {
  conversationId: number
  clientAddress: string | null
  onClose: () => void
}) {
  const products = useStock()
  const propose = useProposeOrder(conversationId)
  const [slots] = useState(() => upcomingSlots())
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [fulfillment, setFulfillment] = useState<'delivery' | 'pickup'>('delivery')
  const [slot, setSlot] = useState(slots[0].value)
  const [address, setAddress] = useState(clientAddress ?? '')
  const closeButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeButton.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // One row per bag format in stock, one per whole animal.
  const rows = useMemo<Row[]>(
    () =>
      (products.data ?? [])
        .filter((p) => p.active)
        .flatMap((p): Row[] =>
          p.sale_type === 'stock'
            ? p.bag_formats
                .filter((f) => f.stock_quantity > 0)
                .map((f) => ({ key: `f${f.id}`, label: `${p.name} ${f.weight_kg} kg`, max: f.stock_quantity, cents: f.price_cents, item: { bag_format_id: f.id } }))
            : [{ key: `p${p.id}`, label: p.name, max: 10, cents: p.unit_price_cents ?? 0, item: { product_id: p.id } }],
        ),
    [products.data],
  )
  const chosen = rows.filter((r) => (quantities[r.key] ?? 0) > 0)
  const total = chosen.reduce((sum, r) => sum + r.cents * quantities[r.key], 0)
  const change = (key: string, delta: number, max: number) =>
    setQuantities((q) => ({ ...q, [key]: Math.min(max, Math.max(0, (q[key] ?? 0) + delta)) }))

  function submit() {
    propose.mutate(
      {
        items: chosen.map((r) => ({ ...r.item, quantity: quantities[r.key] })),
        fulfillment,
        delivery_address: fulfillment === 'delivery' ? address.trim() || undefined : undefined,
        requested_for: slot,
      },
      { onSuccess: onClose },
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <div onClick={onClose} className="absolute inset-0 animate-[sogo-fade_200ms_ease-out] bg-[#1E1916]/50" />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="propose-title"
        className="relative flex max-h-[90dvh] w-full max-w-[480px] animate-[sogo-sheet-up_220ms_ease-out] flex-col rounded-t-[28px] bg-sand md:rounded-[28px] text-lg shadow-2xl"
      >
        <div className="flex items-center gap-3 px-5 pt-4 pb-2">
          <h2 id="propose-title" className="flex-1 font-display text-[24px] font-bold">Préparer une commande</h2>
          <button ref={closeButton} type="button" onClick={onClose} aria-label="Fermer" className="flex size-11 items-center justify-center rounded-xl bg-white transition hover:bg-sand-deep">
            <CloseIcon />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-3">
          {products.isPending && <p className="py-6 text-center text-muted">Chargement…</p>}
          <ul className="flex flex-col rounded-2xl bg-white px-4" aria-label="Produits">
            {rows.map((row) => (
              <li key={row.key} className="flex items-center gap-3 border-b border-[#EFE6D9] py-3 last:border-0">
                <span className="flex-1">
                  <span className="block font-semibold">{row.label}</span>
                  <span className="block text-base text-muted">{formatCents(row.cents)}</span>
                </span>
                <QuantityStepper
                  quantity={quantities[row.key] ?? 0}
                  name={row.label}
                  unit={'bag_format_id' in row.item ? 'sac' : 'bête'}
                  onAdd={() => change(row.key, 1, row.max)}
                  onRemove={() => change(row.key, -1, row.max)}
                  canAdd={(quantities[row.key] ?? 0) < row.max}
                />
              </li>
            ))}
          </ul>

          <div className="mt-4 flex rounded-[14px] bg-sand-deep p-1" role="radiogroup" aria-label="Livraison ou retrait">
            {(
              [
                ['delivery', 'Livraison'],
                ['pickup', 'Retrait'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={fulfillment === value}
                onClick={() => setFulfillment(value)}
                className={`h-12 flex-1 rounded-[11px] transition ${fulfillment === value ? 'bg-white font-bold shadow-sm' : 'text-muted'}`}
              >
                {label}
              </button>
            ))}
          </div>
          {fulfillment === 'delivery' && (
            <label className="mt-3 flex flex-col gap-1">
              Adresse
              <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Adresse du client" className="h-14 rounded-xl border-2 border-line bg-white px-3 outline-none focus:border-brand" />
            </label>
          )}
          <label className="mt-3 flex flex-col gap-1">
            Quand
            <select value={slot} onChange={(e) => setSlot(e.target.value)} className="h-14 rounded-xl border-2 border-line bg-white px-3 outline-none focus:border-brand">
              {slots.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-col gap-2 border-t border-[#E2D6C6] px-5 pt-3 pb-[max(env(safe-area-inset-bottom),16px)]">
          <FormError message={propose.error?.message} />
          <button
            type="button"
            disabled={chosen.length === 0 || propose.isPending}
            onClick={submit}
            className="h-14 rounded-2xl bg-brand font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-brand-dark active:translate-y-0 active:scale-[0.98] disabled:translate-y-0 disabled:opacity-40"
          >
            {propose.isPending ? 'Envoi…' : chosen.length === 0 ? 'Choisissez des produits' : `Envoyer au client · ${formatCents(total)}`}
          </button>
        </div>
      </section>
    </div>
  )
}
