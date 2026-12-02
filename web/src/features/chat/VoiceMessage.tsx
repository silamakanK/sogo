import { useEffect, useRef, useState } from 'react'
import { apiFile } from '../../api/client'
import { formatDuration } from '../../lib/recorder'

// A fixed "waveform" per message (decorative), so bubbles do not all look alike.
function bars(seed: number, count = 28) {
  return Array.from({ length: count }, (_, i) => 30 + ((Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453) % 1 + 1) % 1 * 70)
}

/** A voice message bubble: play / pause, progress over the bars, length. The audio is fetched on first play. */
export function VoiceMessage({ conversationId, messageId, duration, mine }: {
  conversationId: number
  messageId: number
  duration: number
  mine: boolean
}) {
  const audio = useRef<HTMLAudioElement | null>(null)
  const url = useRef<string | null>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'playing' | 'paused' | 'error'>('idle')
  const [progress, setProgress] = useState(0)

  useEffect(
    () => () => {
      audio.current?.pause()
      if (url.current) URL.revokeObjectURL(url.current)
    },
    [],
  )

  async function toggle() {
    if (state === 'playing') {
      audio.current?.pause()
      setState('paused')
      return
    }
    try {
      if (!audio.current) {
        setState('loading')
        const file = await apiFile(`/conversations/${conversationId}/messages/${messageId}/audio`, 'vocal', 'audio/*')
        url.current = URL.createObjectURL(file.blob)
        const element = new Audio(url.current)
        element.ontimeupdate = () => setProgress(element.duration ? element.currentTime / element.duration : 0)
        element.onended = () => {
          setState('paused')
          setProgress(0)
        }
        audio.current = element
      }
      await audio.current.play()
      setState('playing')
    } catch {
      setState('error')
    }
  }

  const played = Math.round(progress * 28)
  const label = state === 'playing' ? 'Mettre en pause le message vocal' : 'Écouter le message vocal'

  return (
    <div className="flex min-w-[220px] items-center gap-3">
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        className={`flex size-11 shrink-0 items-center justify-center rounded-full transition active:scale-95 ${
          mine ? 'bg-white text-brand hover:bg-sand' : 'bg-brand text-white hover:bg-brand-dark'
        }`}
      >
        {state === 'loading' ? (
          <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : state === 'playing' ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
        )}
      </button>
      <span className="flex h-8 flex-1 items-center gap-[2px]" aria-hidden="true">
        {bars(messageId).map((height, i) => (
          <span
            key={i}
            className={`w-[3px] rounded-full ${i < played ? (mine ? 'bg-white' : 'bg-brand') : mine ? 'bg-white/40' : 'bg-[#D9CBBB]'}`}
            style={{ height: `${height}%` }}
          />
        ))}
      </span>
      <span className="w-10 text-right text-sm tabular-nums">{state === 'error' ? '!' : formatDuration(duration)}</span>
    </div>
  )
}
