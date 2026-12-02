import { useEffect, useState } from 'react'

function read() {
  const viewport = typeof window !== 'undefined' ? window.visualViewport : null
  return viewport
    ? { height: Math.round(viewport.height), top: Math.round(viewport.offsetTop) }
    : { height: typeof window !== 'undefined' ? window.innerHeight : 0, top: 0 }
}

/**
 * The part of the screen really visible above the on-screen keyboard. On phones the
 * keyboard does not shrink the page (iOS) or only shrinks the visual viewport
 * (Android): a full-height screen sized on this stays entirely visible.
 */
export function useVisibleViewport() {
  const [visible, setVisible] = useState(read)
  useEffect(() => {
    const update = () => setVisible(read())
    const viewport = window.visualViewport
    viewport?.addEventListener('resize', update)
    viewport?.addEventListener('scroll', update)
    window.addEventListener('resize', update)
    return () => {
      viewport?.removeEventListener('resize', update)
      viewport?.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  return visible
}
