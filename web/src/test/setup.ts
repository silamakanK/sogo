import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'
import { disconnectCable } from '../lib/cable'

afterEach(() => {
  cleanup()
  disconnectCable()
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

// The service worker registration is a Vite virtual module; tests run without it.
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({ needRefresh: [false, () => {}], offlineReady: [false, () => {}], updateServiceWorker: async () => {} }),
}))
