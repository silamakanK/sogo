import type { Order, OrderStatus } from '../../api/types'

type Tone = 'waiting' | 'progress' | 'ready' | 'done' | 'stopped'

export const TONE_CLASSES: Record<Tone, string> = {
  waiting: 'bg-[#EFE6D9] text-muted',
  progress: 'bg-[#FBEFD6] text-[#7A4E0B]',
  ready: 'bg-[#DCEBE2] text-success',
  done: 'bg-[#DCEBE2] text-success',
  stopped: 'bg-[#F6DCD7] text-brand',
}

const LABELS: Record<OrderStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Reçue', tone: 'waiting' },
  validated: { label: 'En préparation', tone: 'progress' },
  requested: { label: 'Demandée', tone: 'waiting' },
  ordered_from_supplier: { label: 'Commandée', tone: 'progress' },
  received: { label: 'En préparation', tone: 'progress' },
  ready: { label: 'Prête', tone: 'ready' },
  delivered: { label: 'Livrée', tone: 'done' },
  picked_up: { label: 'Retirée', tone: 'done' },
  refused: { label: 'Refusée', tone: 'stopped' },
  cancelled: { label: 'Annulée', tone: 'stopped' },
}

export function statusBadge(status: OrderStatus) {
  return LABELS[status]
}

export const FINAL_STATUSES: OrderStatus[] = ['delivered', 'picked_up', 'refused', 'cancelled']

export function isFinal(order: Order) {
  return FINAL_STATUSES.includes(order.status)
}

export interface ProgressStep {
  label: string
  state: 'done' | 'current' | 'todo'
}

/** Four-step progress bar shown to the client (mockup "Mes commandes"). */
export function progressSteps(order: Order): ProgressStep[] {
  const last = order.fulfillment === 'delivery' ? 'Livrée' : 'Retirée'
  const labels = order.sale_type === 'stock'
    ? ['Reçue', 'Validée', 'Préparation', last]
    : ['Demandée', 'Commandée', 'Préparation', last]

  // [steps done, index of the step in progress or -1]
  const progress: Partial<Record<OrderStatus, [number, number]>> = {
    pending: [1, -1],
    validated: [2, 2],
    requested: [1, -1],
    ordered_from_supplier: [2, -1],
    received: [2, 2],
    ready: [3, -1],
    delivered: [4, -1],
    picked_up: [4, -1],
  }
  const [done, current] = progress[order.status] ?? [0, -1]
  return labels.map((label, i) => ({ label, state: i < done ? 'done' : i === current ? 'current' : 'todo' }))
}

export function orderSummary(order: Order) {
  if (order.sale_type === 'on_order') {
    return order.items.map((i) => (i.quantity > 1 ? `${i.quantity} × ${i.product_name}` : i.product_name)).join(', ')
  }
  return `${order.bags_count} sac${order.bags_count > 1 ? 's' : ''}`
}
