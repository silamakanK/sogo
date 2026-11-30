import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { getConsumer } from '../../lib/cable'
import { LiveContext, type Notice } from './live'

const NOTICE_MS = 8000
let nextId = 1

export type LiveHandler = (message: Record<string, unknown>, queryClient: QueryClient) => Omit<Notice, 'id'> | null

/** Subscribes to one Action Cable channel; the handler refreshes data and may return a notice to show. */
export function LiveProvider({ channel, onMessage, children }: { channel: string; onMessage: LiveHandler; children: ReactNode }) {
  const queryClient = useQueryClient()
  const [notices, setNotices] = useState<Notice[]>([])
  const handler = useRef(onMessage)
  handler.current = onMessage

  const dismiss = useCallback((id: number) => setNotices((list) => list.filter((n) => n.id !== id)), [])

  useEffect(() => {
    const consumer = getConsumer()
    if (!consumer) return
    const subscription = consumer.subscriptions.create(channel, {
      received: (message: Record<string, unknown>) => {
        const notice = handler.current(message, queryClient)
        if (!notice) return
        const id = nextId++
        setNotices((list) => [...list.slice(-2), { ...notice, id }])
        window.setTimeout(() => dismiss(id), NOTICE_MS)
      },
    })
    return () => {
      subscription.unsubscribe()
    }
  }, [channel, queryClient, dismiss])

  const value = useMemo(() => ({ notices, dismiss }), [notices, dismiss])
  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>
}
