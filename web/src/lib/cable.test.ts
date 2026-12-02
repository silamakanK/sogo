import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cableSubscriptions } from '../test/setup'
import { subscribe } from './cable'

describe('subscribe', () => {
  beforeEach(() => {
    localStorage.setItem('sogo.token', 'jwt')
    cableSubscriptions.length = 0
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('keeps one subscription when a component unmounts and mounts again at once', () => {
    const first = vi.fn()
    const second = vi.fn()
    const stop = subscribe({ channel: 'ConversationChannel', conversation_id: 2 }, first)
    stop()
    subscribe({ channel: 'ConversationChannel', conversation_id: 2 }, second)
    vi.advanceTimersByTime(5000)

    expect(cableSubscriptions).toHaveLength(1)
    cableSubscriptions[0].received({ type: 'message' })
    expect(second).toHaveBeenCalledWith({ type: 'message' })
    expect(first).not.toHaveBeenCalled()
  })

  it('creates a new subscription once the previous one was dropped', () => {
    const stop = subscribe('OrdersChannel', vi.fn())
    stop()
    vi.advanceTimersByTime(999)
    subscribe('OrdersChannel', vi.fn())()
    expect(cableSubscriptions).toHaveLength(1)

    vi.advanceTimersByTime(1000)
    subscribe('OrdersChannel', vi.fn())
    expect(cableSubscriptions).toHaveLength(2)
  })
})
