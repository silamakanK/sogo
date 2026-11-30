import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import type { ButcherProduct } from '../../api/types'
import { Button } from '../../components/Button'
import { FormError } from '../../components/FormError'
import { ButcherPage } from '../../layouts/ButcherLayout'
import { centsToInput, parseEuros } from '../../lib/money-input'
import { formatCents } from '../../lib/money'
import { useSaveProduct, useStock, type ProductInput } from './api'

const WEIGHTS = [5, 10, 20] as const
const inputClass = 'h-14 w-full rounded-xl border-2 border-line bg-white px-3 text-right text-lg outline-none focus:border-brand'

export function ProductsPage() {
  const products = useStock()
  const [creating, setCreating] = useState(false)
  const stock = products.data?.filter((p) => p.sale_type === 'stock') ?? []
  const onOrder = products.data?.filter((p) => p.sale_type === 'on_order') ?? []

  return (
    <ButcherPage>
      <h1 className="font-display text-[32px] font-bold">Produits et prix</h1>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="h-14 flex-1 rounded-2xl bg-brand text-lg font-bold text-white"
        >
          {creating ? 'Fermer' : '+ Nouveau produit'}
        </button>
        <Link
          to="/boucher/clients"
          className="flex h-14 flex-1 items-center justify-center rounded-2xl border-2 border-line bg-white text-lg font-semibold text-ink no-underline"
        >
          Mes clients
        </Link>
      </div>

      {creating && <NewProductForm onDone={() => setCreating(false)} />}
      {products.isPending && <p className="py-10 text-center text-muted">Chargement…</p>}
      {products.isError && <FormError message={products.error.message} />}

      {stock.map((product) => (
        <BagProductForm key={product.id} product={product} />
      ))}
      {onOrder.map((product) => (
        <OnOrderRow key={product.id} product={product} />
      ))}
    </ButcherPage>
  )
}

function commonThreshold(product: ButcherProduct) {
  return Math.max(0, ...product.bag_formats.map((f) => f.alert_threshold))
}

function BagProductForm({ product }: { product: ButcherProduct }) {
  const save = useSaveProduct()
  const [prices, setPrices] = useState<Record<number, string>>(() =>
    Object.fromEntries(WEIGHTS.map((w) => [w, centsToInput(product.bag_formats.find((f) => f.weight_kg === w)?.price_cents)])),
  )
  const [threshold, setThreshold] = useState(String(commonThreshold(product)))
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSaved(false)
    const formats: ProductInput['formats'] = []
    for (const weight of WEIGHTS) {
      const raw = prices[weight].trim()
      const cents = raw === '' ? '' : parseEuros(raw)
      if (cents === null) return setError(`Prix du sac de ${weight} kg invalide`)
      formats.push({ weight_kg: weight, price_cents: cents })
    }
    const alert = Number.parseInt(threshold, 10)
    if (Number.isNaN(alert) || alert < 0) return setError("Seuil d'alerte invalide")
    save.mutate({ id: product.id, product: { formats, alert_threshold: alert } }, { onSuccess: () => setSaved(true) })
  }

  return (
    <form onSubmit={submit} aria-label={product.name} className={`flex flex-col gap-3 rounded-[20px] bg-white p-4 ${product.active ? '' : 'opacity-70'}`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-bold">{product.name}</h2>
        {!product.active && <span className="text-lg font-semibold text-muted">Masqué</span>}
      </div>
      {WEIGHTS.map((weight) => (
        <label key={weight} className="flex items-center justify-between gap-3 text-lg">
          <span>Sac {weight} kg</span>
          <span className="flex w-40 items-center gap-2">
            <input
              inputMode="decimal"
              value={prices[weight]}
              onChange={(e) => setPrices((p) => ({ ...p, [weight]: e.target.value }))}
              placeholder="—"
              aria-label={`Prix sac ${weight} kg`}
              className={inputClass}
            />
            <span>€</span>
          </span>
        </label>
      ))}
      <label className="flex items-center justify-between gap-3 text-lg">
        <span>Alerte sous</span>
        <span className="flex w-40 items-center gap-2">
          <input
            inputMode="numeric"
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
            aria-label="Seuil d'alerte"
            className={inputClass}
          />
          <span>sacs</span>
        </span>
      </label>
      <p className="text-lg text-muted">Laissez un prix vide si vous ne vendez pas ce format.</p>
      <FormError message={error ?? save.error?.message} />
      {saved && <p role="status" className="text-lg font-semibold text-success">Enregistré</p>}
      <div className="flex gap-2">
        <Button type="submit" disabled={save.isPending} className="h-14 flex-[2] text-lg">
          Enregistrer
        </Button>
        <button
          type="button"
          disabled={save.isPending}
          onClick={() => save.mutate({ id: product.id, product: { active: !product.active } })}
          className="h-14 flex-1 rounded-2xl border-2 border-line text-lg font-semibold"
        >
          {product.active ? 'Masquer' : 'Afficher'}
        </button>
      </div>
    </form>
  )
}

function OnOrderRow({ product }: { product: ButcherProduct }) {
  const save = useSaveProduct()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(product.name)
  const [price, setPrice] = useState(centsToInput(product.unit_price_cents))
  const [error, setError] = useState<string | null>(null)

  function submit(event: FormEvent) {
    event.preventDefault()
    const cents = parseEuros(price)
    if (cents === null) return setError('Prix invalide')
    save.mutate({ id: product.id, product: { name: name.trim(), unit_price_cents: cents } }, { onSuccess: () => setEditing(false) })
  }

  if (!editing) {
    return (
      <div className={`flex items-center gap-3 rounded-[20px] bg-white p-4 ${product.active ? '' : 'opacity-70'}`}>
        <div className="flex-1">
          <div className="text-xl font-bold">{product.name}</div>
          <div className="text-lg text-muted">
            Sur commande · {formatCents(product.unit_price_cents ?? 0)} la bête{product.active ? '' : ' · masqué'}
          </div>
        </div>
        <button type="button" onClick={() => setEditing(true)} className="h-12 px-2 text-lg font-semibold text-brand">
          Modifier
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} aria-label={product.name} className="flex flex-col gap-3 rounded-[20px] bg-white p-4">
      <label className="flex flex-col gap-1 text-lg">
        Nom
        <input value={name} onChange={(e) => setName(e.target.value)} className={`${inputClass} text-left`} />
      </label>
      <label className="flex items-center justify-between gap-3 text-lg">
        <span>Prix de la bête</span>
        <span className="flex w-40 items-center gap-2">
          <input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} aria-label="Prix de la bête" className={inputClass} />
          <span>€</span>
        </span>
      </label>
      <FormError message={error ?? save.error?.message} />
      <div className="flex gap-2">
        <Button type="submit" disabled={save.isPending} className="h-14 flex-[2] text-lg">
          Enregistrer
        </Button>
        <button
          type="button"
          onClick={() => save.mutate({ id: product.id, product: { active: !product.active } }, { onSuccess: () => setEditing(false) })}
          className="h-14 flex-1 rounded-2xl border-2 border-line text-lg font-semibold"
        >
          {product.active ? 'Masquer' : 'Afficher'}
        </button>
      </div>
      <button type="button" onClick={() => setEditing(false)} className="h-12 text-lg text-muted">
        Annuler
      </button>
    </form>
  )
}

function NewProductForm({ onDone }: { onDone: () => void }) {
  const save = useSaveProduct()
  const [saleType, setSaleType] = useState<'stock' | 'on_order'>('stock')
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [prices, setPrices] = useState<Record<number, string>>({ 5: '', 10: '', 20: '' })
  const [unitPrice, setUnitPrice] = useState('')
  const [threshold, setThreshold] = useState('2')
  const [error, setError] = useState<string | null>(null)

  function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!name.trim()) return setError('Donnez un nom au produit')
    const product: ProductInput = { name: name.trim(), category: category.trim() || undefined, sale_type: saleType }
    if (saleType === 'on_order') {
      const cents = parseEuros(unitPrice)
      if (cents === null) return setError('Prix de la bête invalide')
      product.unit_price_cents = cents
    } else {
      product.formats = []
      for (const weight of WEIGHTS) {
        const raw = prices[weight].trim()
        const cents = raw === '' ? '' : parseEuros(raw)
        if (cents === null) return setError(`Prix du sac de ${weight} kg invalide`)
        product.formats.push({ weight_kg: weight, price_cents: cents })
      }
      product.alert_threshold = Number.parseInt(threshold, 10) || 0
    }
    save.mutate({ product }, { onSuccess: onDone })
  }

  return (
    <form onSubmit={submit} aria-label="Nouveau produit" className="flex flex-col gap-3 rounded-[20px] border-2 border-brand bg-white p-4">
      <h2 className="text-xl font-bold">Nouveau produit</h2>
      <div className="flex rounded-[14px] bg-sand-deep p-1" role="radiogroup" aria-label="Type de vente">
        {(
          [
            ['stock', 'Au sac'],
            ['on_order', 'Sur commande'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={saleType === value}
            onClick={() => setSaleType(value)}
            className={`h-12 flex-1 rounded-[11px] text-lg ${saleType === value ? 'bg-white font-bold shadow-sm' : 'text-muted'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <label className="flex flex-col gap-1 text-lg">
        Nom
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. : Merguez" className={`${inputClass} text-left`} />
      </label>
      <label className="flex flex-col gap-1 text-lg">
        Catégorie
        <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Agneau, Bœuf, Volaille…" className={`${inputClass} text-left`} />
      </label>
      {saleType === 'stock' ? (
        <>
          {WEIGHTS.map((weight) => (
            <label key={weight} className="flex items-center justify-between gap-3 text-lg">
              <span>Sac {weight} kg</span>
              <span className="flex w-40 items-center gap-2">
                <input
                  inputMode="decimal"
                  value={prices[weight]}
                  onChange={(e) => setPrices((p) => ({ ...p, [weight]: e.target.value }))}
                  placeholder="—"
                  aria-label={`Prix sac ${weight} kg`}
                  className={inputClass}
                />
                <span>€</span>
              </span>
            </label>
          ))}
          <label className="flex items-center justify-between gap-3 text-lg">
            <span>Alerte sous</span>
            <span className="flex w-40 items-center gap-2">
              <input inputMode="numeric" value={threshold} onChange={(e) => setThreshold(e.target.value)} aria-label="Seuil d'alerte" className={inputClass} />
              <span>sacs</span>
            </span>
          </label>
        </>
      ) : (
        <label className="flex items-center justify-between gap-3 text-lg">
          <span>Prix de la bête</span>
          <span className="flex w-40 items-center gap-2">
            <input inputMode="decimal" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} aria-label="Prix de la bête" className={inputClass} />
            <span>€</span>
          </span>
        </label>
      )}
      <FormError message={error ?? save.error?.message} />
      <Button type="submit" disabled={save.isPending} className="h-14 text-lg">
        Créer le produit
      </Button>
    </form>
  )
}
