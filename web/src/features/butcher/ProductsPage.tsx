import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import type { ButcherProduct } from '../../api/types'
import { FormError } from '../../components/FormError'
import { CloseIcon, EditIcon } from '../../components/icons/nav'
import { ButcherPage } from '../../layouts/ButcherLayout'
import { centsToInput, parseEuros } from '../../lib/money-input'
import { formatCents } from '../../lib/money'
import { MeatImage } from '../catalog/MeatImage'
import { useSaveProduct, useStock, type ProductInput } from './api'

const WEIGHTS = [5, 10, 20] as const
type Filter = 'all' | 'stock' | 'on_order' | 'hidden'
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Tous' },
  { value: 'stock', label: 'Au sac' },
  { value: 'on_order', label: 'Sur commande' },
  { value: 'hidden', label: 'Masqués' },
]

/** The catalogue as the butcher manages it: find a product, see its prices and stock, edit it in one place. */
export function ProductsPage() {
  const products = useStock()
  const save = useSaveProduct()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [editing, setEditing] = useState<ButcherProduct | 'new' | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const list = useMemo(() => {
    const term = query.trim().toLowerCase()
    return (products.data ?? [])
      .filter((p) => (filter === 'hidden' ? !p.active : filter === 'all' ? true : p.active && p.sale_type === filter))
      .filter((p) => !term || `${p.name} ${p.category ?? ''}`.toLowerCase().includes(term))
      .sort((a, b) => Number(a.sale_type === 'on_order') - Number(b.sale_type === 'on_order') || a.name.localeCompare(b.name, 'fr'))
  }, [products.data, query, filter])
  const count = (f: Filter) =>
    (products.data ?? []).filter((p) => (f === 'hidden' ? !p.active : f === 'all' ? true : p.active && p.sale_type === f)).length

  return (
    <ButcherPage>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-[32px] font-bold">Produits et prix</h1>
        <button
          type="button"
          onClick={() => setEditing('new')}
          className="h-14 rounded-2xl bg-brand px-5 text-lg font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-brand-dark active:translate-y-0 active:scale-[0.98]"
        >
          + Nouveau produit
        </button>
      </div>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Chercher un produit"
        aria-label="Chercher un produit"
        className="h-14 w-full rounded-2xl border-2 border-line bg-white px-4 text-lg outline-none focus:border-brand"
      />
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1" role="group" aria-label="Filtrer les produits">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            aria-pressed={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={`h-11 shrink-0 rounded-full px-4 text-lg transition ${
              filter === f.value ? 'bg-ink font-semibold text-sand' : 'border border-line bg-white text-ink hover:border-ink/40'
            }`}
          >
            {f.label} <span className={filter === f.value ? 'text-sand/70' : 'text-muted'}>{count(f.value)}</span>
          </button>
        ))}
      </div>

      {notice && (
        <p role="status" className="rounded-2xl bg-[#E4EDE7] p-4 text-lg font-semibold text-success">
          {notice}
        </p>
      )}
      <FormError message={products.error?.message ?? save.error?.message} />
      {products.isPending && <p className="py-10 text-center text-muted">Chargement…</p>}
      {products.isSuccess && list.length === 0 && (
        <p className="rounded-2xl bg-white p-5 text-center text-lg text-muted">Aucun produit ici.</p>
      )}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {list.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onEdit={() => setEditing(product)}
            onToggle={() =>
              save.mutate(
                { id: product.id, product: { active: !product.active } },
                { onSuccess: () => setNotice(`${product.name} ${product.active ? 'masqué du' : 'visible dans le'} catalogue`) },
              )
            }
            busy={save.isPending}
          />
        ))}
      </div>

      {editing && (
        <ProductEditor
          product={editing === 'new' ? null : editing}
          categories={[...new Set((products.data ?? []).map((p) => p.category).filter((c): c is string => Boolean(c)))]}
          onClose={() => setEditing(null)}
          onSaved={(name) => {
            setEditing(null)
            setNotice(`${name} enregistré`)
          }}
        />
      )}
    </ButcherPage>
  )
}

function ProductCard({ product, onEdit, onToggle, busy }: { product: ButcherProduct; onEdit: () => void; onToggle: () => void; busy: boolean }) {
  const formats = [...product.bag_formats].sort((a, b) => a.weight_kg - b.weight_kg)
  return (
    <article aria-label={product.name} className={`flex flex-col gap-3 rounded-[20px] bg-white p-4 shadow-sm transition hover:shadow-md ${product.active ? '' : 'opacity-70'}`}>
      <div className="flex items-center gap-3">
        <MeatImage product={product} size={56} className="shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl font-bold">{product.name}</h2>
          <div className="text-lg text-muted">
            {product.category ?? 'Sans catégorie'} · {product.sale_type === 'stock' ? 'au sac' : 'sur commande'}
          </div>
        </div>
        {!product.active && <span className="rounded-full bg-sand-deep px-3 py-1 text-base font-semibold text-muted">Masqué</span>}
      </div>

      {product.sale_type === 'stock' ? (
        <ul className="flex flex-wrap gap-2" aria-label={`Formats de ${product.name}`}>
          {formats.map((f) => (
            <li
              key={f.id}
              className={`rounded-xl px-3 py-2 text-base ${f.below_threshold ? 'bg-[#FBEDEA] text-[#6E1F14]' : 'bg-sand text-ink'}`}
            >
              <span className="font-bold">{f.weight_kg} kg</span> · {formatCents(f.price_cents)}
              <span className="block text-sm">{f.stock_quantity === 0 ? 'rupture' : `${f.stock_quantity} en stock`}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl bg-sand px-3 py-2 text-lg">
          <span className="font-bold">{formatCents(product.unit_price_cents ?? 0)}</span> la bête
        </p>
      )}

      <div className="mt-auto flex gap-2">
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Modifier ${product.name}`}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-line bg-white text-lg font-semibold transition hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-sm active:translate-y-0 active:scale-[0.98]"
        >
          <EditIcon />
          Modifier
        </button>
        <button
          type="button"
          onClick={onToggle}
          disabled={busy}
          className="h-12 rounded-xl px-3 text-lg font-semibold text-muted transition hover:bg-sand hover:text-ink"
        >
          {product.active ? 'Masquer' : 'Afficher'}
        </button>
      </div>
    </article>
  )
}

/** One form for creating and editing: which bag formats are sold, at what price, alert threshold. */
function ProductEditor({ product, categories, onClose, onSaved }: {
  product: ButcherProduct | null
  categories: string[]
  onClose: () => void
  onSaved: (name: string) => void
}) {
  const save = useSaveProduct()
  const closeButton = useRef<HTMLButtonElement>(null)
  const [saleType, setSaleType] = useState<'stock' | 'on_order'>(product?.sale_type ?? 'stock')
  const [name, setName] = useState(product?.name ?? '')
  const [category, setCategory] = useState(product?.category ?? '')
  const [sold, setSold] = useState<Record<number, boolean>>(() =>
    Object.fromEntries(WEIGHTS.map((w) => [w, product ? product.bag_formats.some((f) => f.weight_kg === w) : w !== 20])),
  )
  const [prices, setPrices] = useState<Record<number, string>>(() =>
    Object.fromEntries(WEIGHTS.map((w) => [w, centsToInput(product?.bag_formats.find((f) => f.weight_kg === w)?.price_cents)])),
  )
  const [unitPrice, setUnitPrice] = useState(centsToInput(product?.unit_price_cents))
  const [threshold, setThreshold] = useState(product ? Math.max(0, ...product.bag_formats.map((f) => f.alert_threshold)) : 2)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    closeButton.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!name.trim()) return setError('Donnez un nom au produit')
    const input: ProductInput = { name: name.trim(), category: category.trim() || undefined }
    if (!product) input.sale_type = saleType
    if (saleType === 'on_order') {
      const cents = parseEuros(unitPrice)
      if (cents === null) return setError('Prix de la bête invalide')
      input.unit_price_cents = cents
    } else {
      input.formats = []
      for (const weight of WEIGHTS) {
        if (!sold[weight]) {
          input.formats.push({ weight_kg: weight, price_cents: '' })
          continue
        }
        const cents = parseEuros(prices[weight])
        if (cents === null) return setError(`Indiquez le prix du sac de ${weight} kg`)
        input.formats.push({ weight_kg: weight, price_cents: cents })
      }
      if (!WEIGHTS.some((w) => sold[w])) return setError('Choisissez au moins un format de sac')
      input.alert_threshold = threshold
    }
    save.mutate({ id: product?.id, product: input }, { onSuccess: () => onSaved(name.trim()) })
  }

  const stockOf = (weight: number) => product?.bag_formats.find((f) => f.weight_kg === weight)?.stock_quantity

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <div onClick={onClose} className="absolute inset-0 animate-[sogo-fade_200ms_ease-out] bg-[#1E1916]/50" />
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-label={product ? `Modifier ${product.name}` : 'Nouveau produit'}
        className="relative flex max-h-[92dvh] w-full max-w-[560px] animate-[sogo-sheet-up_220ms_ease-out] flex-col rounded-t-[28px] bg-sand text-lg shadow-2xl md:rounded-[28px]"
      >
        <div className="flex items-center gap-3 px-5 pt-4 pb-2">
          <h2 className="flex-1 font-display text-[24px] font-bold">{product ? `Modifier ${product.name}` : 'Nouveau produit'}</h2>
          <button ref={closeButton} type="button" onClick={onClose} aria-label="Fermer" className="flex size-11 items-center justify-center rounded-xl bg-white transition hover:bg-sand-deep">
            <CloseIcon />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 pb-4">
          {!product && (
            <div className="flex rounded-[14px] bg-sand-deep p-1" role="radiogroup" aria-label="Comment il se vend">
              {(
                [
                  ['stock', 'Au sac (5, 10, 20 kg)'],
                  ['on_order', 'Bête entière sur commande'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={saleType === value}
                  onClick={() => setSaleType(value)}
                  className={`min-h-12 flex-1 rounded-[11px] px-2 transition ${saleType === value ? 'bg-white font-bold shadow-sm' : 'text-muted'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <label className="flex flex-col gap-1">
            Nom
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. : Merguez" className="h-14 rounded-xl border-2 border-line bg-white px-3 outline-none focus:border-brand" />
          </label>
          <label className="flex flex-col gap-1">
            Catégorie
            <input value={category} onChange={(e) => setCategory(e.target.value)} list="product-categories" placeholder="Agneau, Bœuf, Volaille…" className="h-14 rounded-xl border-2 border-line bg-white px-3 outline-none focus:border-brand" />
            <datalist id="product-categories">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </label>

          {saleType === 'stock' ? (
            <>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 font-semibold">Formats vendus et prix du sac</legend>
                {WEIGHTS.map((weight) => (
                  <div key={weight} className={`flex items-center gap-3 rounded-2xl bg-white p-3 ${sold[weight] ? '' : 'opacity-70'}`}>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={sold[weight]}
                      aria-label={`Je vends le sac de ${weight} kg`}
                      onClick={() => setSold((s) => ({ ...s, [weight]: !s[weight] }))}
                      className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${sold[weight] ? 'bg-success' : 'bg-line'}`}
                    >
                      <span className={`absolute top-1 size-6 rounded-full bg-white shadow transition-all ${sold[weight] ? 'left-7' : 'left-1'}`} />
                    </button>
                    <span className="flex-1">
                      <span className="block font-bold">Sac de {weight} kg</span>
                      {stockOf(weight) !== undefined && <span className="block text-base text-muted">{stockOf(weight)} en stock</span>}
                    </span>
                    <span className="flex w-36 items-center gap-1.5">
                      <input
                        inputMode="decimal"
                        value={prices[weight]}
                        onChange={(e) => setPrices((p) => ({ ...p, [weight]: e.target.value }))}
                        disabled={!sold[weight]}
                        placeholder="Prix"
                        aria-label={`Prix du sac de ${weight} kg`}
                        className="h-12 w-full rounded-xl border-2 border-line bg-white px-3 text-right outline-none focus:border-brand disabled:bg-sand"
                      />
                      €
                    </span>
                  </div>
                ))}
              </fieldset>
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3">
                <span>
                  <span className="block font-semibold">Alerte de stock</span>
                  <span className="block text-base text-muted">Prévenir quand il reste {threshold} sac{threshold > 1 ? 's' : ''} ou moins</span>
                </span>
                <span className="flex items-center gap-2">
                  <button type="button" onClick={() => setThreshold((t) => Math.max(0, t - 1))} aria-label="Baisser le seuil d'alerte" className="flex size-11 items-center justify-center rounded-xl border border-line bg-sand text-xl">−</button>
                  <span className="w-8 text-center text-xl font-bold" aria-label="Seuil d'alerte">{threshold}</span>
                  <button type="button" onClick={() => setThreshold((t) => Math.min(99, t + 1))} aria-label="Monter le seuil d'alerte" className="flex size-11 items-center justify-center rounded-xl bg-brand text-xl text-white">+</button>
                </span>
              </div>
              {product && <p className="text-base text-muted">Le stock se met à jour dans l'onglet Stock (arrivages et recomptages).</p>}
            </>
          ) : (
            <label className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3">
              <span className="font-semibold">Prix de la bête</span>
              <span className="flex w-40 items-center gap-1.5">
                <input inputMode="decimal" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} aria-label="Prix de la bête" className="h-12 w-full rounded-xl border-2 border-line bg-white px-3 text-right outline-none focus:border-brand" />
                €
              </span>
            </label>
          )}
        </div>

        <div className="flex flex-col gap-2 border-t border-[#E2D6C6] px-5 pt-3 pb-[max(env(safe-area-inset-bottom),16px)]">
          <FormError message={error ?? save.error?.message} />
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="h-14 flex-1 rounded-2xl border-2 border-line bg-white font-semibold transition hover:border-ink/40">
              Annuler
            </button>
            <button
              type="submit"
              disabled={save.isPending}
              className="h-14 flex-[2] rounded-2xl bg-brand font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-brand-dark active:translate-y-0 active:scale-[0.98] disabled:opacity-50"
            >
              {save.isPending ? 'Enregistrement…' : product ? 'Enregistrer' : 'Créer le produit'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
