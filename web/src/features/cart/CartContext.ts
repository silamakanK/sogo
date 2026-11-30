import { createContext, useContext } from 'react'

/** A cart line is either a bag format ("bag") or a whole animal sold on order ("animal"). */
export type CartKey = `bag:${number}` | `animal:${number}`
export type CartLines = Partial<Record<CartKey, number>>

export interface CartState {
  lines: CartLines
  add: (key: CartKey) => void
  remove: (key: CartKey) => void
  clear: () => void
}

export const CartContext = createContext<CartState | null>(null)

export function useCart(): CartState {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}

export const bagKey = (id: number): CartKey => `bag:${id}`
export const animalKey = (id: number): CartKey => `animal:${id}`
