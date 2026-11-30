const formatter = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

/** Amounts are stored in cents on the API side. */
export function formatCents(cents: number): string {
  return formatter.format(cents / 100)
}
