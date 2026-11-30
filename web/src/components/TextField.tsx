import { forwardRef, useId, type InputHTMLAttributes } from 'react'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
}

export const TextField = forwardRef<HTMLInputElement, Props>(function TextField(
  { label, error, className = '', ...props },
  ref,
) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        ref={ref}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`h-13 rounded-xl border bg-white px-4 text-base outline-none focus:border-brand ${
          error ? 'border-brand' : 'border-line'
        } ${className}`}
        {...props}
      />
      {error && (
        <p id={errorId} className="text-sm text-brand">
          {error}
        </p>
      )}
    </div>
  )
})
