import { useState, type ReactNode } from 'react'
import { apiFile } from '../api/client'

/**
 * Downloads a PDF from the API. The request needs the session token, so it goes
 * through fetch and a temporary link instead of a plain <a href>.
 */
export function PdfButton({ path, filename, label, ariaLabel, className = '', icon }: {
  path: string
  filename: string
  label: string
  ariaLabel?: string
  className?: string
  icon?: ReactNode
}) {
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle')

  async function download() {
    setState('loading')
    try {
      const file = await apiFile(path, filename)
      const url = URL.createObjectURL(file.blob)
      const link = document.createElement('a')
      link.href = url
      link.download = file.filename
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
      setState('idle')
    } catch {
      setState('error')
    }
  }

  return (
    <button
      type="button"
      onClick={download}
      disabled={state === 'loading'}
      aria-label={ariaLabel ?? label}
      className={`font-semibold disabled:opacity-50 ${state === 'error' ? 'text-brand' : ''} ${className}`}
    >
      {icon}
      {state === 'loading' ? 'Préparation…' : state === 'error' ? 'Échec, réessayer' : label}
    </button>
  )
}
