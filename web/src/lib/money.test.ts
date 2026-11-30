import { expect, it } from 'vitest'
import { formatCents } from './money'

it('formats cents as euros', () => {
  expect(formatCents(12_500).replace(/\s/g, ' ')).toBe('125,00 €')
})
