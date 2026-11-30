import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'ghost'

const styles: Record<Variant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-dark disabled:opacity-60',
  ghost: 'bg-white text-ink border border-line hover:bg-sand-deep',
}

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={`h-14 rounded-[14px] px-5 text-[17px] font-semibold transition-colors ${styles[variant]} ${className}`}
      {...props}
    />
  )
}
