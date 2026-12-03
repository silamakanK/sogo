import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'

export interface Features {
  whatsapp: boolean
  voice: boolean
  google: boolean
}

/** What this installation has switched on (WhatsApp keys, Gemini key…). */
export function useFeatures() {
  return useQuery({ queryKey: ['features'], queryFn: () => api<Features>('/features'), staleTime: 10 * 60_000 })
}
