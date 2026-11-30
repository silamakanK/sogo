import { useLive } from './live'

const TONES = { info: 'bg-ink text-sand', alert: 'bg-brand text-white', success: 'bg-success text-white' }

/** Short live notices at the top of the screen; tap to dismiss. */
export function Notices({ large = false }: { large?: boolean }) {
  const { notices, dismiss } = useLive()
  if (notices.length === 0) return null
  return (
    <div className="fixed inset-x-0 top-3 z-30 mx-auto flex max-w-[480px] flex-col gap-2 px-4" aria-live="polite">
      {notices.map((notice) => (
        <button
          key={notice.id}
          type="button"
          onClick={() => dismiss(notice.id)}
          className={`min-h-12 rounded-2xl px-4 py-3 text-left font-semibold shadow-lg ${large ? 'text-lg' : 'text-[15px]'} ${TONES[notice.tone]}`}
        >
          {notice.text}
        </button>
      ))}
    </div>
  )
}
