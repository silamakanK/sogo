import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { Product } from '../../api/types'

export function useProducts() {
  return useQuery({
    queryKey: ['products'],
    queryFn: async () => (await api<{ products: Product[] }>('/products')).products,
    staleTime: 30_000,
  })
}
