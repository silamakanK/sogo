export type Role = 'client' | 'butcher'
export type ClientType = 'restaurant' | 'individual'

export interface User {
  id: number
  name: string
  email: string | null
  phone: string
  role: Role
  client_type: ClientType | null
  address: string | null
  active: boolean
  whatsapp_opt_in?: boolean
}

export interface Session {
  token: string
  user: User
}

export type SaleType = 'stock' | 'on_order'
export type Fulfillment = 'delivery' | 'pickup'
export type OrderStatus =
  | 'pending' | 'validated' | 'refused' | 'requested' | 'ordered_from_supplier'
  | 'received' | 'ready' | 'delivered' | 'picked_up' | 'cancelled'

export interface BagFormat {
  id: number
  weight_kg: number
  price_cents: number
  available: boolean
  /** Set only when stock is low ("Plus que N sacs"). */
  remaining: number | null
}

export interface Product {
  id: number
  name: string
  description: string | null
  category: string | null
  sale_type: SaleType
  unit_price_cents: number | null
  bag_formats: BagFormat[]
}

export interface OrderItem {
  id: number
  product_id: number
  bag_format_id: number | null
  product_name: string
  weight_kg: number | null
  quantity: number
  unit_price_cents: number
  subtotal_cents: number
}

export interface Order {
  id: number
  status: OrderStatus
  sale_type: SaleType
  fulfillment: Fulfillment
  delivery_address: string | null
  requested_for: string | null
  total_cents: number
  paid_at: string | null
  invoice_number?: string | null
  note: string | null
  created_at: string
  bags_count: number
  items: OrderItem[]
}

export interface OrderEvent {
  name: string
  label: string
}

export interface ButcherOrder extends Order {
  customer: Pick<User, 'id' | 'name' | 'phone' | 'client_type' | 'address'>
  available_events: OrderEvent[]
}

export interface StockAlert {
  bag_format_id: number
  product_name: string
  weight_kg: number
  stock_quantity: number
  alert_threshold: number
  message: string
}

export interface TodaySummary {
  to_prepare: { count: number; new_count: number }
  to_deliver: { count: number; pickup_count: number }
  to_collect: { count: number; amount_cents: number }
  unread_messages: number
  alerts: StockAlert[]
}

export interface ButcherBagFormat {
  id: number
  weight_kg: number
  price_cents: number
  stock_quantity: number
  alert_threshold: number
  below_threshold: boolean
}

export interface ButcherProduct {
  id: number
  name: string
  description: string | null
  category: string | null
  sale_type: SaleType
  unit_price_cents: number | null
  active: boolean
  bag_formats: ButcherBagFormat[]
}

export interface Message {
  id: number
  conversation_id: number
  sender_id: number
  /** null for a voice message */
  body: string | null
  read_at: string | null
  created_at: string
  /** seconds, for a voice message (audio at /conversations/:id/messages/:id/audio) */
  audio_duration?: number | null
  /** "Commande créée par le boucher" card */
  order_proposal?: OrderProposal | null
}

export interface OrderProposal {
  id: number
  status: 'pending' | 'confirmed' | 'declined' | 'withdrawn'
  fulfillment: Fulfillment
  delivery_address: string | null
  requested_for: string | null
  lines: { label: string; quantity: number; unit_price_cents: number }[]
  total_cents: number
  order_ids: number[]
}

export interface Conversation {
  id: number
  last_message_at: string | null
  client: Pick<User, 'id' | 'name' | 'phone' | 'client_type' | 'address'>
  last_message: { body: string; sender_id: number; created_at: string } | null
  unread_count: number
}

export interface Settlement {
  id: number
  week_start: string
  amount_cents: number
  status: 'open' | 'paid'
  paid_at: string | null
  orders_count: number
  customer: Pick<User, 'id' | 'name' | 'phone'>
}

export interface Balance {
  amount_cents: number
  week_start: string
  settlements: { id: number; week_start: string; amount_cents: number; orders: Order[] }[]
}

export interface Customer {
  id: number
  name: string
  email: string | null
  phone: string
  client_type: ClientType
  address: string | null
  active: boolean
  orders_count: number
}

export interface VoiceCommand {
  id: number
  transcript: string
  status: 'proposed' | 'not_understood' | 'executed' | 'cancelled' | 'failed'
  summary: string | null
  /** one line per request of the sentence */
  steps?: string[]
  result: string | null
  executed_at: string | null
  created_at: string
}

export type StatsPeriod = 'week' | 'month' | 'year'

export interface ButcherStats {
  period: StatsPeriod
  from: string
  to: string
  revenue_cents: number
  previous_revenue_cents: number
  orders_count: number
  average_basket_cents: number
  bags_sold: number
  whole_animals: number
  cancelled_count: number
  unpaid_cents: number
  by_client_type: Record<'restaurant' | 'individual', { revenue_cents: number; orders_count: number }>
  series: { label: string; date: string; revenue_cents: number }[]
  top_products: { name: string; quantity: number; revenue_cents: number }[]
  top_customers: { id: number; name: string; client_type: ClientType | null; orders_count: number; revenue_cents: number }[]
}
