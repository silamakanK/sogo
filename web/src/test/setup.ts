import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

// Tests never open a real WebSocket: capture ButcherChannel callbacks instead.
export const cableSubscriptions: { channel: string; received: (data: unknown) => void }[] = []
vi.mock('@rails/actioncable', () => ({
  createConsumer: () => ({
    subscriptions: {
      create: (channel: string, mixin: { received: (data: unknown) => void }) => {
        cableSubscriptions.push({ channel, received: mixin.received })
        return { unsubscribe() {} }
      },
    },
    disconnect() {},
  }),
}))
