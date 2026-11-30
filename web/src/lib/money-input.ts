/** "65,00" or "65.5" or "65" → 6500 cents; null when not a valid amount. */
export function parseEuros(value: string): number | null {
  const cleaned = value.replace(/\s|€/g, '').replace(',', '.')
  if (cleaned === '') return null
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null
  return Math.round(Number(cleaned) * 100)
}

/** 6500 → "65,00" for an input field. */
export function centsToInput(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return ''
  return (cents / 100).toFixed(2).replace('.', ',')
}
