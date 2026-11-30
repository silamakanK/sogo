import { expect, it } from 'vitest'
import { centsToInput, parseEuros } from './money-input'

it('parses French amounts', () => {
  expect(parseEuros('65,00')).toBe(6_500)
  expect(parseEuros('130,5')).toBe(13_050)
  expect(parseEuros('12 €')).toBe(1_200)
  expect(parseEuros('')).toBeNull()
  expect(parseEuros('abc')).toBeNull()
  expect(parseEuros('1,234')).toBeNull()
  expect(centsToInput(6_500)).toBe('65,00')
  expect(centsToInput(null)).toBe('')
})
