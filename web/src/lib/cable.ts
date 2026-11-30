import { createConsumer, type Consumer } from '@rails/actioncable'
import { API_URL, tokenStore } from '../api/client'

let consumer: Consumer | null = null
let consumerToken: string | null = null

/** One Action Cable connection per signed-in user, authenticated with the JWT. */
export function getConsumer(): Consumer | null {
  const token = tokenStore.get()
  if (!token || typeof WebSocket === 'undefined') return null
  if (consumer && consumerToken === token) return consumer
  consumer?.disconnect()
  consumer = createConsumer(`${API_URL.replace(/^http/, 'ws')}/cable?token=${encodeURIComponent(token)}`)
  consumerToken = token
  return consumer
}

export function disconnectCable() {
  consumer?.disconnect()
  consumer = null
  consumerToken = null
}
