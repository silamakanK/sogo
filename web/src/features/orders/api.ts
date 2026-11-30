import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { Fulfillment, Order } from '../../api/types'

export interface OrderInput {
  fulfillment: Fulfillment
  delivery_address?: string
  requested_for?: string
  note?: string
  items: ({ bag_format_id: number; quantity: number } | { product_id: number; quantity: number })[]
}

export function useOrders() {
  return useQuery({
    queryKey: ['orders'],
    queryFn: async () => (await api<{ orders: Order[] }>('/orders')).orders,
  })
}

export function useCreateOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (order: OrderInput) =>
      (await api<{ orders: Order[] }>('/orders', { method: 'POST', body: { order } })).orders,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
    },
  })
}

export function useReorder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (orderId: number) =>
      (await api<{ orders: Order[] }>(`/orders/${orderId}/reorder`, { method: 'POST' })).orders,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
  })
}
