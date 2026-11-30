export type Role = 'client' | 'butcher'
export type ClientType = 'restaurant' | 'individual'

export interface User {
  id: number
  name: string
  email: string | null
  phone: string
  role: Role
  client_type: ClientType | null
  address: string | null
  active: boolean
}

export interface Session {
  token: string
  user: User
}
