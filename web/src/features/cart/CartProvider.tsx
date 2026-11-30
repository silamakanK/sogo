import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { CartContext, type CartKey, type CartLines } from './CartContext'

const MAX_PER_LINE = 50

function storageKey(userId: number) {
  return `sogo.cart.${userId}`
}

function load(userId: number): CartLines {
  try {
    return JSON.parse(localStorage.getItem(storageKey(userId)) ?? '{}') as CartLines
  } catch {
    return {}
  }
}

export function CartProvider({ userId, children }: { userId: number; children: ReactNode }) {
  const [lines, setLines] = useState<CartLines>(() => load(userId))

  useEffect(() => {
    localStorage.setItem(storageKey(userId), JSON.stringify(lines))
  }, [userId, lines])

  const add = useCallback((key: CartKey) => {
    setLines((current) => ({ ...current, [key]: Math.min((current[key] ?? 0) + 1, MAX_PER_LINE) }))
  }, [])

  const remove = useCallback((key: CartKey) => {
    setLines((current) => {
      const next = { ...current }
      const quantity = (next[key] ?? 0) - 1
      if (quantity > 0) next[key] = quantity
      else delete next[key]
      return next
    })
  }, [])

  const clear = useCallback(() => setLines({}), [])

  const value = useMemo(() => ({ lines, add, remove, clear }), [lines, add, remove, clear])
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
