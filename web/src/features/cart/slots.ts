export interface Slot {
  value: string
  label: string
}

const SLOT_HOURS = [
  { hour: 9, label: 'matin' },
  { hour: 14, label: 'après-midi' },
] as const

const weekday = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric' })

/** Delivery / pickup slots for the next three days, starting tomorrow. */
export function upcomingSlots(now = new Date()): Slot[] {
  const slots: Slot[] = []
  for (let offset = 1; offset <= 3; offset++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
    const dayLabel = offset === 1 ? 'Demain' : capitalize(weekday.format(day))
    for (const { hour, label } of SLOT_HOURS) {
      const at = new Date(day)
      at.setHours(hour, 0, 0, 0)
      slots.push({ value: at.toISOString(), label: `${dayLabel} ${label}` })
    }
  }
  return slots
}

const slotDay = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })

/** "demain matin", "jeudi 3 décembre après-midi"… */
export function describeSlot(iso: string | null, now = new Date()): string | null {
  if (!iso) return null
  const date = new Date(iso)
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()
  const part = date.getHours() < 12 ? 'matin' : 'après-midi'
  if (sameDay(date, now)) return `aujourd'hui ${part}`
  if (sameDay(date, tomorrow)) return `demain ${part}`
  return `${slotDay.format(date)} ${part}`
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}
