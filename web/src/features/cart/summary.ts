import type { BagFormat, Product } from '../../api/types'
import type { CartLines } from './CartContext'

export interface CartRow {
  key: `bag:${number}` | `animal:${number}`
  product: Product
  format: BagFormat | null
  quantity: number
  unitPriceCents: number
  available: boolean
}

/** Joins the stored cart quantities with the live catalogue (prices, availability). */
export function cartRows(lines: CartLines, products: Product[] | undefined): CartRow[] {
  if (!products) return []
  const rows: CartRow[] = []
  for (const product of products) {
    if (product.sale_type === 'on_order') {
      const quantity = lines[`animal:${product.id}`]
      if (quantity) {
        rows.push({ key: `animal:${product.id}`, product, format: null, quantity,
                    unitPriceCents: product.unit_price_cents ?? 0, available: true })
      }
      continue
    }
    for (const format of product.bag_formats) {
      const quantity = lines[`bag:${format.id}`]
      if (quantity) {
        rows.push({ key: `bag:${format.id}`, product, format, quantity,
                    unitPriceCents: format.price_cents, available: format.available })
      }
    }
  }
  return rows
}

export function cartTotals(rows: CartRow[]) {
  return rows.reduce(
    (acc, row) => ({
      bags: acc.bags + (row.format ? row.quantity : 0),
      animals: acc.animals + (row.format ? 0 : row.quantity),
      cents: acc.cents + row.quantity * row.unitPriceCents,
    }),
    { bags: 0, animals: 0, cents: 0 },
  )
}

export function countLabel({ bags, animals }: { bags: number; animals: number }) {
  const parts = []
  if (bags) parts.push(`${bags} sac${bags > 1 ? 's' : ''}`)
  if (animals) parts.push(`${animals} bête${animals > 1 ? 's' : ''}`)
  return parts.join(' · ') || 'vide'
}
