import { describe, expect, it } from 'vitest'
import { describeSlot, upcomingSlots } from './slots'

describe('slots', () => {
  const now = new Date(2026, 10, 30, 15, 0) // Monday 30 November, 15:00

  it('offers morning and afternoon for the next three days', () => {
    const slots = upcomingSlots(now)
    expect(slots.map((s) => s.label)).toEqual([
      'Demain matin', 'Demain après-midi', 'Mercredi 2 matin', 'Mercredi 2 après-midi', 'Jeudi 3 matin', 'Jeudi 3 après-midi',
    ])
    expect(new Date(slots[0].value).getHours()).toBe(9)
  })

  it('describes a slot relative to today', () => {
    expect(describeSlot(new Date(2026, 11, 1, 9).toISOString(), now)).toBe('demain matin')
    expect(describeSlot(null, now)).toBeNull()
  })
})
