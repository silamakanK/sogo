import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import type { Message } from '../../api/types'
import { BackIcon } from '../../components/icons'
import { SendIcon } from '../../components/icons/Send'
import { FormError } from '../../components/FormError'
import { getConsumer } from '../../lib/cable'
import { useAuth } from '../auth/AuthContext'
import { appendMessage, useMessages, useSendMessage } from './api'

const dayFormat = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
const timeFormat = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' })

function dayLabel(iso: string) {
  const date = new Date(iso)
  const today = new Date()
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  if (date.toDateString() === today.toDateString()) return "Aujourd'hui"
  if (date.toDateString() === yesterday.toDateString()) return 'Hier'
  const label = dayFormat.format(date)
  return label.charAt(0).toUpperCase() + label.slice(1)
}

/** One chat thread, live through ConversationChannel. Used by the client and by the butcher. */
export function ChatThread({ conversationId, title, subtitle, backTo, large = false }: {
  conversationId: number
  title: string
  subtitle?: string
  backTo: string
  large?: boolean
}) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const thread = useMessages(conversationId)
  const send = useSendMessage(conversationId)
  const [draft, setDraft] = useState('')
  const bottom = useRef<HTMLDivElement>(null)
  const messages = thread.data?.messages ?? []

  useEffect(() => {
    const consumer = getConsumer()
    if (!consumer) return
    const subscription = consumer.subscriptions.create(
      { channel: 'ConversationChannel', conversation_id: conversationId },
      { received: (data: { type: string; message: Message }) => data.type === 'message' && appendMessage(queryClient, data.message) },
    )
    return () => {
      subscription.unsubscribe()
    }
  }, [conversationId, queryClient])

  useEffect(() => {
    bottom.current?.scrollIntoView?.({ block: 'end' })
  }, [messages.length])

  function submit(event: FormEvent) {
    event.preventDefault()
    const body = draft.trim()
    if (!body) return
    send.mutate(body, { onSuccess: () => setDraft('') })
  }

  const text = large ? 'text-lg' : 'text-[15px]'
  let lastDay = ''

  return (
    <main className="mx-auto flex h-dvh w-full max-w-[480px] flex-col">
      <header className="flex items-center gap-3 border-b border-[#E2D6C6] bg-sand px-5 pt-[52px] pb-3">
        <Link to={backTo} aria-label="Retour" className="flex size-11 items-center justify-center rounded-xl bg-white text-ink">
          <BackIcon />
        </Link>
        <div className="flex size-11 items-center justify-center rounded-full bg-brand font-display text-lg font-bold text-white" aria-hidden="true">
          {title.charAt(0).toUpperCase()}
        </div>
        <div>
          <h1 className={`font-semibold ${large ? 'text-xl' : 'text-base'}`}>{title}</h1>
          {subtitle && <div className={`${large ? 'text-lg' : 'text-[13px]'} text-muted`}>{subtitle}</div>}
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-2 overflow-y-auto px-5 py-4" aria-live="polite" aria-label="Messages">
        {thread.isPending && <p className="text-center text-muted">Chargement…</p>}
        {thread.isSuccess && messages.length === 0 && (
          <p className={`text-center text-muted ${text}`}>Aucun message. Écrivez le premier !</p>
        )}
        {messages.map((message) => {
          const mine = message.sender_id === user?.id
          const day = dayLabel(message.created_at)
          const showDay = day !== lastDay
          lastDay = day
          return (
            <div key={message.id} className="flex flex-col">
              {showDay && <div className="my-2 text-center text-[13px] text-muted">{day}</div>}
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${text} ${
                  mine ? 'self-end rounded-br-md bg-brand text-white' : 'self-start rounded-bl-md bg-white text-ink'
                }`}
              >
                {message.body}
                <div className={`mt-0.5 text-right text-[11px] ${mine ? 'text-white/70' : 'text-muted'}`}>
                  {timeFormat.format(new Date(message.created_at))}
                </div>
              </div>
            </div>
          )
        })}
        <div ref={bottom} />
      </div>

      <form onSubmit={submit} className="flex flex-col gap-2 border-t border-[#E2D6C6] bg-white px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <FormError message={send.error?.message} />
        <div className="flex items-center gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Écrire un message"
            aria-label="Écrire un message"
            maxLength={2000}
            className={`h-12 flex-1 rounded-full border border-line bg-sand px-4 outline-none focus:border-brand ${text}`}
          />
          <button
            type="submit"
            aria-label="Envoyer"
            disabled={!draft.trim() || send.isPending}
            className="flex size-12 items-center justify-center rounded-full bg-brand text-white disabled:opacity-40"
          >
            <SendIcon />
          </button>
        </div>
      </form>
    </main>
  )
}
