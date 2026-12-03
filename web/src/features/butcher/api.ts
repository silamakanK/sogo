import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { ButcherOrder, ButcherProduct, ButcherStats, Customer, Settlement, StatsPeriod, TodaySummary } from '../../api/types'

export type OrdersView = 'a_preparer' | 'pretes' | 'terminees'

export function useToday() {
  return useQuery({
    queryKey: ['butcher', 'today'],
    queryFn: () => api<TodaySummary>('/butcher/today'),
    refetchInterval: 60_000,
  })
}

export function useButcherOrders(view: OrdersView) {
  return useQuery({
    queryKey: ['butcher', 'orders', view],
    queryFn: async () => (await api<{ orders: ButcherOrder[] }>(`/butcher/orders?view=${view}`)).orders,
  })
}

export function useTransition() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ orderId, event }: { orderId: number; event: string }) =>
      (await api<{ order: ButcherOrder }>(`/butcher/orders/${orderId}/transition`, { method: 'PATCH', body: { event } })).order,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['butcher'] }),
  })
}

export function useStock() {
  return useQuery({
    queryKey: ['butcher', 'products'],
    queryFn: async () => (await api<{ products: ButcherProduct[] }>('/butcher/products')).products,
  })
}

export function useArrival() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (items: { bag_format_id: number; quantity: number }[]) =>
      api<{ bags: number }>('/butcher/stock_movements', { method: 'POST', body: { kind: 'arrival', items } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['butcher'] }),
  })
}

export function useAdjustment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ bagFormatId, counted }: { bagFormatId: number; counted: number }) =>
      api<{ stock_quantity: number }>('/butcher/stock_movements', {
        method: 'POST',
        body: { kind: 'adjustment', bag_format_id: bagFormatId, counted },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['butcher'] }),
  })
}

export function useDeliveryRoute() {
  return useQuery({
    queryKey: ['butcher', 'route'],
    queryFn: () => api<{ maps_url: string | null; orders: ButcherOrder[] }>('/butcher/delivery_route'),
  })
}

export interface SettlementsData {
  total_cents: number
  restaurants_count: number
  open: Settlement[]
  paid: Settlement[]
}

export function useSettlements(history: boolean) {
  return useQuery({
    queryKey: ['butcher', 'settlements', history],
    queryFn: () => api<SettlementsData>(`/butcher/settlements${history ? '?history=1' : ''}`),
  })
}

export function usePaySettlement() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api<{ settlement: Settlement }>(`/butcher/settlements/${id}/pay`, { method: 'PATCH' }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['butcher'] }),
  })
}

export interface ProductInput {
  name?: string
  category?: string
  description?: string
  sale_type?: 'stock' | 'on_order'
  unit_price_cents?: number | null
  active?: boolean
  alert_threshold?: number
  formats?: { weight_kg: number; price_cents: number | '' }[]
}

export function useSaveProduct() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, product }: { id?: number; product: ProductInput }) =>
      api<{ product: ButcherProduct }>(id ? `/butcher/products/${id}` : '/butcher/products', {
        method: id ? 'PATCH' : 'POST',
        body: { product },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['butcher'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
    },
  })
}

export function useCustomers(query: string) {
  return useQuery({
    queryKey: ['butcher', 'customers', query],
    queryFn: async () =>
      (await api<{ customers: Customer[] }>(`/butcher/customers${query ? `?q=${encodeURIComponent(query)}` : ''}`)).customers,
  })
}

export function useSaveCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, customer }: { id?: number; customer: Partial<Customer> & { password?: string } }) =>
      api<{ customer: Customer }>(id ? `/butcher/customers/${id}` : '/butcher/customers', {
        method: id ? 'PATCH' : 'POST',
        body: { customer },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['butcher', 'customers'] }),
  })
}

/** The butcher gives a client who forgot it a new password; the API answers it once. */
export function useResetCustomerPassword() {
  return useMutation({
    mutationFn: (id: number) => api<{ password: string }>(`/butcher/customers/${id}/reset_password`, { method: 'POST' }),
  })
}

export function useStats(period: StatsPeriod) {
  return useQuery({
    queryKey: ['butcher', 'stats', period],
    queryFn: () => api<ButcherStats>(`/butcher/stats?period=${period}`),
    placeholderData: (previous) => previous,
  })
}
