import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Product } from '../../api/types'
import { SearchIcon } from '../../components/icons'
import { ClientPage } from '../../layouts/ClientLayout'
import { formatCents } from '../../lib/money'
import { useAuth } from '../auth/AuthContext'
import { useCart } from '../cart/CartContext'
import { cartRows, cartTotals, countLabel } from '../cart/summary'
import { useProducts } from './api'
import { OnOrderCard } from './OnOrderCard'
import { ProductCard } from './ProductCard'

const ON_ORDER_FILTER = 'Sur commande'
const ALL = 'Tout'

function normalize(value: string) {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

export function CatalogPage() {
  const { user } = useAuth()
  const { lines } = useCart()
  const products = useProducts()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState(ALL)

  const stockProducts = useMemo(() => products.data?.filter((p) => p.sale_type === 'stock') ?? [], [products.data])
  const onOrderProducts = useMemo(() => products.data?.filter((p) => p.sale_type === 'on_order') ?? [], [products.data])
  const categories = useMemo(
    () => [...new Set(stockProducts.map((p) => p.category).filter((c): c is string => Boolean(c)))],
    [stockProducts],
  )

  const matches = (product: Product) => !query || normalize(product.name).includes(normalize(query))
  const visibleStock = filter === ON_ORDER_FILTER ? [] : stockProducts.filter(
    (p) => (filter === ALL || p.category === filter) && matches(p),
  )
  const visibleOnOrder = filter === ALL || filter === ON_ORDER_FILTER ? onOrderProducts.filter(matches) : []

  const totals = cartTotals(cartRows(lines, products.data))
  const hasCart = totals.bags + totals.animals > 0

  return (
    <ClientPage bottomSpace={hasCart ? 78 + 72 : 78}>
      <header className="flex flex-col gap-3.5 px-5 pt-3 pb-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[13px] text-muted">Bonjour</div>
            <div className="font-display text-2xl font-extrabold">{user?.name}</div>
          </div>
        </div>
        <label className="flex h-[46px] items-center gap-2.5 rounded-xl border border-[#E2D6C6] bg-white px-3.5 text-muted">
          <SearchIcon />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Chercher une viande"
            aria-label="Chercher une viande"
            className="flex-1 bg-transparent text-[15px] text-ink outline-none"
          />
        </label>
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1" role="group" aria-label="Filtrer par catégorie">
          {[ALL, ...categories, ...(onOrderProducts.length ? [ON_ORDER_FILTER] : [])].map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={filter === name}
              onClick={() => setFilter(name)}
              className={`h-9 shrink-0 rounded-full px-3.5 text-[13px] ${
                filter === name ? 'bg-ink font-semibold text-white' : 'border border-line font-medium text-ink'
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      </header>

      <section className="flex flex-col gap-3 px-5 pt-1" aria-label="Produits">
        {products.isPending && <p className="py-10 text-center text-muted">Chargement du catalogue…</p>}
        {products.isError && (
          <p role="alert" className="py-10 text-center text-brand">
            {products.error.message}
          </p>
        )}
        <div className="grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visibleStock.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
          {visibleOnOrder.length > 0 && <OnOrderCard products={visibleOnOrder} />}
        </div>
        {products.isSuccess && visibleStock.length === 0 && visibleOnOrder.length === 0 && (
          <p className="py-10 text-center text-muted">Aucun produit ne correspond.</p>
        )}
      </section>

      {hasCart && (
        <Link
          to="/panier"
          className="fixed inset-x-5 bottom-[92px] z-10 mx-auto flex h-14 max-w-[390px] items-center justify-between rounded-2xl bg-brand px-5 font-semibold text-white no-underline shadow-lg transition hover:-translate-y-0.5 hover:bg-brand-dark hover:text-white md:max-w-[460px] lg:bottom-6 lg:left-[264px]"
        >
          <span>Voir le panier · {countLabel(totals)}</span>
          <span>{formatCents(totals.cents)}</span>
        </Link>
      )}
    </ClientPage>
  )
}
