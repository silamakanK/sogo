import { createConsumer, type Consumer, type Subscription } from '@rails/actioncable'
import { API_URL, tokenStore } from '../api/client'

let consumer: Consumer | null = null
let consumerToken: string | null = null

type Handler = (data: Record<string, unknown>) => void
interface Entry {
  subscription: Subscription
  handlers: Set<Handler>
  timer?: number
}
const entries = new Map<string, Entry>()

/** One Action Cable connection per signed-in user, authenticated with the JWT. */
export function getConsumer(): Consumer | null {
  const token = tokenStore.get()
  if (!token || typeof WebSocket === 'undefined') return null
  if (consumer && consumerToken === token) return consumer
  disconnectCable()
  consumer = createConsumer(`${API_URL.replace(/^http/, 'ws')}/cable?token=${encodeURIComponent(token)}`)
  consumerToken = token
  return consumer
}

export function disconnectCable() {
  entries.forEach((entry) => window.clearTimeout(entry.timer))
  entries.clear()
  consumer?.disconnect()
  consumer = null
  consumerToken = null
}

/**
 * Listens to a channel; returns the function that stops listening.
 *
 * One subscription is shared per channel, and it is dropped one second after its
 * last listener leaves. A component that unmounts and mounts again right away
 * (React strict mode, quick navigation) keeps the same subscription: otherwise the
 * server receives subscribe / unsubscribe / subscribe at once, processes them in
 * parallel, and can end up with no subscription while the page thinks it has one.
 */
export function subscribe(channel: string | { channel: string; [key: string]: unknown }, handler: Handler): () => void {
  const current = getConsumer()
  if (!current) return () => {}
  const key = JSON.stringify(channel)
  let entry = entries.get(key)
  if (entry) {
    window.clearTimeout(entry.timer)
    entry.timer = undefined
  } else {
    const handlers = new Set<Handler>()
    const subscription = current.subscriptions.create(channel, {
      received: (data: Record<string, unknown>) => handlers.forEach((h) => h(data)),
    })
    entry = { subscription, handlers }
    entries.set(key, entry)
  }
  const active = entry
  active.handlers.add(handler)
  return () => {
    active.handlers.delete(handler)
    if (active.handlers.size > 0) return
    active.timer = window.setTimeout(() => {
      if (active.handlers.size > 0 || entries.get(key) !== active) return
      active.subscription.unsubscribe()
      entries.delete(key)
    }, 1000)
  }
}
