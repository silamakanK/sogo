import { forwardRef, useId, type InputHTMLAttributes } from 'react'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  /** Butcher screens: 18 px text minimum. */
  large?: boolean
}

export const TextField = forwardRef<HTMLInputElement, Props>(function TextField(
  { label, error, large = false, className = '', ...props },
  ref,
) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={`font-semibold ${large ? 'text-lg' : 'text-sm'}`}>
        {label}
      </label>
      <input
        id={id}
        ref={ref}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`rounded-xl border bg-white px-4 outline-none focus:border-brand ${large ? 'h-14 text-lg' : 'h-13 text-base'} ${
          error ? 'border-brand' : 'border-line'
        } ${className}`}
        {...props}
      />
      {error && (
        <p id={errorId} className={`text-brand ${large ? 'text-lg' : 'text-sm'}`}>
          {error}
        </p>
      )}
    </div>
  )
})
