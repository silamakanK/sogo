import type { ClientType } from '../../api/types'

export const CLIENT_TYPE_OPTIONS: { value: ClientType; label: string }[] = [
  { value: 'restaurant', label: 'Restaurant' },
  { value: 'individual', label: 'Particulier' },
]

export function parseClientType(value: string | null): ClientType {
  return value === 'individual' ? 'individual' : 'restaurant'
}
