import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import type { Message } from '../../api/types'
import { BackIcon } from '../../components/icons'
import { MicIcon } from '../../components/icons/Mic'
import { SendIcon } from '../../components/icons/Send'
import { FormError } from '../../components/FormError'
import { subscribe } from '../../lib/cable'
import { canRecord, formatDuration, microphoneError, preferredAudioFormat } from '../../lib/recorder'
import { useVisibleViewport } from '../../lib/viewport'
import { useAuth } from '../auth/AuthContext'
import { appendMessage, replaceMessage, useMessages, useSendMessage } from './api'
import { OrderProposalCard } from './OrderProposalCard'
import { ProposeOrderSheet } from './ProposeOrderSheet'
import { VoiceMessage } from './VoiceMessage'

const MAX_VOICE_SECONDS = 180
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

/**
 * One chat thread, live through ConversationChannel. Used by the client and by the butcher.
 * The screen is sized on the part visible above the keyboard, so the messages and the
 * input always stay on screen together.
 */
export function ChatThread({ conversationId, title, subtitle, backTo, large = false, proposeOrder }: {
  conversationId: number
  title: string
  subtitle?: string
  backTo: string
  large?: boolean
  /** Butcher side: lets him prepare an order for this client from the chat. */
  proposeOrder?: { clientAddress: string | null }
}) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const thread = useMessages(conversationId)
  const send = useSendMessage(conversationId)
  const [draft, setDraft] = useState('')
  const [proposing, setProposing] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const nearBottom = useRef(true)
  const viewport = useVisibleViewport()
  const messages = thread.data?.messages ?? []

  useEffect(
    () =>
      subscribe({ channel: 'ConversationChannel', conversation_id: conversationId }, (data) => {
        const message = data.message as Message
        if (data.type === 'message') appendMessage(queryClient, message)
        if (data.type === 'message_updated') replaceMessage(queryClient, message)
      }),
    [conversationId, queryClient],
  )

  // The page behind must not scroll while the chat fills the screen.
  useEffect(() => {
    const previous = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = previous
    }
  }, [])

  const scrollToEnd = useCallback(() => {
    const element = list.current
    if (element) element.scrollTop = element.scrollHeight
  }, [])

  // New message, or the keyboard opened/closed: keep the last message in view
  // (unless the person scrolled up to read older messages).
  useLayoutEffect(() => {
    if (nearBottom.current) scrollToEnd()
  }, [messages.length, viewport.height, scrollToEnd])

  function onScroll() {
    const element = list.current
    if (element) nearBottom.current = element.scrollHeight - element.scrollTop - element.clientHeight < 80
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const body = draft.trim()
    if (!body) return
    nearBottom.current = true
    send.mutate({ body }, { onSuccess: () => setDraft('') })
  }

  const text = large ? 'text-lg' : 'text-[15px]'
  let lastDay = ''

  return (
    <main
      className="fixed inset-x-0 top-0 mx-auto flex w-full max-w-[480px] flex-col bg-sand md:max-w-3xl md:border-x md:border-[#E2D6C6]"
      style={{ height: viewport.height || '100dvh', transform: viewport.top ? `translateY(${viewport.top}px)` : undefined }}
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-[#E2D6C6] bg-sand px-4 pt-[max(env(safe-area-inset-top),12px)] pb-3">
        <Link to={backTo} aria-label="Retour" className="flex size-11 items-center justify-center rounded-xl bg-white text-ink transition hover:bg-sand-deep active:scale-95">
          <BackIcon />
        </Link>
        <div className="flex size-11 items-center justify-center rounded-full bg-brand font-display text-lg font-bold text-white" aria-hidden="true">
          {title.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <h1 className={`truncate font-semibold ${large ? 'text-xl' : 'text-base'}`}>{title}</h1>
          {subtitle && <div className={`${large ? 'text-lg' : 'text-[13px]'} text-muted`}>{subtitle}</div>}
        </div>
      </header>

      <div
        ref={list}
        onScroll={onScroll}
        className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain px-4 py-4"
        aria-live="polite"
        aria-label="Messages"
      >
        {/* Pushes a short thread down against the input, like a messaging app. */}
        <div className="flex-1" aria-hidden="true" />
        {thread.isPending && <p className="text-center text-muted">Chargement…</p>}
        {thread.isSuccess && messages.length === 0 && (
          <p className={`text-center text-muted ${text}`}>Aucun message. Écrivez ou enregistrez le premier !</p>
        )}
        {messages.map((message) => {
          const mine = message.sender_id === user?.id
          const day = dayLabel(message.created_at)
          const showDay = day !== lastDay
          lastDay = day
          if (message.order_proposal) {
            return (
              <div key={message.id} className="flex flex-col">
                {showDay && <div className="my-2 text-center text-[13px] text-muted">{day}</div>}
                <OrderProposalCard proposal={message.order_proposal} viewer={proposeOrder ? 'butcher' : 'client'} large={large} />
              </div>
            )
          }
          return (
            <div key={message.id} className="flex flex-col">
              {showDay && <div className="my-2 text-center text-[13px] text-muted">{day}</div>}
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 shadow-sm ${text} ${
                  mine ? 'self-end rounded-br-md bg-brand text-white' : 'self-start rounded-bl-md bg-white text-ink'
                }`}
              >
                {message.audio_duration ? (
                  <VoiceMessage conversationId={conversationId} messageId={message.id} duration={message.audio_duration} mine={mine} />
                ) : (
                  <span className="whitespace-pre-wrap break-words">{message.body}</span>
                )}
                <div className={`mt-0.5 text-right text-[11px] ${mine ? 'text-white/70' : 'text-muted'}`}>
                  {timeFormat.format(new Date(message.created_at))}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <Composer
        draft={draft}
        setDraft={setDraft}
        onSubmit={submit}
        onFocus={() => {
          nearBottom.current = true
          window.setTimeout(scrollToEnd, 250)
        }}
        onVoice={(audio, duration) => {
          nearBottom.current = true
          send.mutate({ audio, duration })
        }}
        sending={send.isPending}
        error={send.error?.message}
        text={text}
        onProposeOrder={proposeOrder ? () => setProposing(true) : undefined}
      />
      {proposing && proposeOrder && (
        <ProposeOrderSheet conversationId={conversationId} clientAddress={proposeOrder.clientAddress} onClose={() => setProposing(false)} />
      )}
    </main>
  )
}

function Composer({ draft, setDraft, onSubmit, onFocus, onVoice, sending, error, text, onProposeOrder }: {
  draft: string
  setDraft: (value: string) => void
  onSubmit: (event: FormEvent) => void
  onFocus: () => void
  onVoice: (audio: Blob, duration: number) => void
  sending: boolean
  error?: string
  text: string
  onProposeOrder?: () => void
}) {
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [micError, setMicError] = useState<string | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const startedAt = useRef(0)
  const cancelled = useRef(false)

  // Timer, and automatic stop at the maximum length.
  useEffect(() => {
    if (!recording) return
    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - startedAt.current) / 1000
      setSeconds(elapsed)
      if (elapsed >= MAX_VOICE_SECONDS) recorder.current?.stop()
    }, 250)
    return () => window.clearInterval(timer)
  }, [recording])

  useEffect(() => () => {
    cancelled.current = true
    recorder.current?.stop()
  }, [])

  async function startRecording() {
    setMicError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const chunks: Blob[] = []
      const rec = new MediaRecorder(stream, preferredAudioFormat())
      rec.ondataavailable = (event) => event.data.size > 0 && chunks.push(event.data)
      rec.onstop = () => {
        stream.getTracks().forEach((track) => track.stop())
        setRecording(false)
        const duration = (Date.now() - startedAt.current) / 1000
        if (cancelled.current || duration < 1) return
        onVoice(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }), Math.min(duration, MAX_VOICE_SECONDS))
      }
      recorder.current = rec
      cancelled.current = false
      startedAt.current = Date.now()
      setSeconds(0)
      rec.start()
      setRecording(true)
    } catch (err) {
      setMicError(microphoneError(err))
    }
  }

  function stop(send: boolean) {
    cancelled.current = !send
    recorder.current?.stop()
  }

  const round = 'flex size-12 shrink-0 items-center justify-center rounded-full transition active:scale-95 disabled:opacity-40'

  return (
    <form
      onSubmit={onSubmit}
      className="flex shrink-0 flex-col gap-2 border-t border-[#E2D6C6] bg-white px-3 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))]"
    >
      <FormError message={micError ?? error} />
      {recording ? (
        <div className="flex items-center gap-2" role="status" aria-label="Enregistrement en cours">
          <button type="button" onClick={() => stop(false)} aria-label="Annuler l'enregistrement" className={`${round} bg-sand text-muted hover:text-brand`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
          </button>
          <div className={`flex h-12 flex-1 items-center gap-2.5 rounded-full bg-[#FBEDEA] px-4 text-brand ${text}`}>
            <span className="size-3 animate-pulse rounded-full bg-brand" aria-hidden="true" />
            <span className="font-semibold tabular-nums">{formatDuration(seconds)}</span>
            <span className="truncate text-[#6E1F14]">Enregistrement…</span>
          </div>
          <button type="button" onClick={() => stop(true)} aria-label="Envoyer le message vocal" className={`${round} bg-brand text-white shadow-md hover:bg-brand-dark`}>
            <SendIcon />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          {onProposeOrder && (
            <button
              type="button"
              onClick={onProposeOrder}
              aria-label="Préparer une commande pour ce client"
              title="Préparer une commande"
              className={`${round} border-2 border-success bg-white text-success hover:bg-[#E4EDE7]`}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z" /><path d="M12 8v6M9 11h6" /></svg>
            </button>
          )}
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={onFocus}
            placeholder="Écrire un message"
            aria-label="Écrire un message"
            maxLength={2000}
            enterKeyHint="send"
            className={`h-12 min-w-0 flex-1 rounded-full border border-line bg-sand px-4 outline-none transition focus:border-brand focus:bg-white ${text}`}
          />
          {draft.trim() || !canRecord() ? (
            <button type="submit" aria-label="Envoyer" disabled={!draft.trim() || sending} className={`${round} bg-brand text-white shadow-md hover:bg-brand-dark`}>
              <SendIcon />
            </button>
          ) : (
            <button type="button" onClick={startRecording} disabled={sending} aria-label="Enregistrer un message vocal" className={`${round} bg-brand text-white shadow-md hover:bg-brand-dark`}>
              {sending ? <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <MicIcon />}
            </button>
          )}
        </div>
      )}
    </form>
  )
}
