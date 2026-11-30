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
      className={`h-14 flex-1 rounded-2xl text-lg font-semibold disabled:opacity-50 ${
        armed ? 'bg-brand text-white' : 'border-2 border-brand bg-white text-brand'
      }`}
    >
      {armed ? confirmLabel : label}
    </button>
  )
}
