import { useEffect, useState } from 'react'

/** Destructive action in two taps: the first tap asks to confirm, the second one acts. */
export function ConfirmButton({ label, confirmLabel, onConfirm, disabled }: {
  label: string
  confirmLabel: string
  onConfirm: () => void
  disabled?: boolean
}) {
  const [armed, setArmed] = useState(false)

  useEffect(() => {
    if (!armed) return
    const timer = window.setTimeout(() => setArmed(false), 4000)
    return () => window.clearTimeout(timer)
  }, [armed])

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}
      className={`h-14 flex-1 rounded-2xl text-lg font-semibold transition duration-150 focus-visible:ring-4 focus-visible:ring-brand/25 focus-visible:outline-none active:scale-[0.98] disabled:opacity-50 ${
        armed
          ? 'animate-pulse bg-brand text-white shadow-[0_6px_16px_-8px_rgba(142,42,28,0.9)]'
          : 'border-2 border-brand bg-white text-brand hover:-translate-y-0.5 hover:bg-[#FBEDEA] hover:shadow-md active:translate-y-0'
      }`}
    >
      {armed ? confirmLabel : label}
    </button>
  )
}
