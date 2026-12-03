import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'

export interface PublicShop {
  name: string
  address: string | null
  phone: string | null
  siret: string | null
  vat_number: string | null
}

/** The shop's public details (filled by the butcher in « Mon compte »), readable without signing in. */
export function usePublicShop({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    enabled,
    queryKey: ['shop', 'public'],
    queryFn: async () => (await api<{ shop: PublicShop }>('/shop')).shop,
    staleTime: 10 * 60_000,
  })
}
