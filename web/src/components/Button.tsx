import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'ghost'

const styles: Record<Variant, string> = {
  primary: 'bg-brand text-white shadow-[0_6px_16px_-8px_rgba(142,42,28,0.8)] hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-[0_10px_22px_-10px_rgba(142,42,28,0.8)] disabled:translate-y-0 disabled:opacity-60 disabled:shadow-none',
  ghost: 'bg-white text-ink border border-line hover:-translate-y-0.5 hover:border-ink/30 hover:bg-sand-deep hover:shadow-sm',
}

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={`h-14 rounded-[14px] px-5 text-[17px] font-semibold transition duration-150 focus-visible:ring-4 focus-visible:ring-brand/20 focus-visible:outline-none active:translate-y-0 active:scale-[0.98] ${styles[variant]} ${className}`}
      {...props}
    />
  )
}
