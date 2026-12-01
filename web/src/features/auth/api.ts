import { api } from '../../api/client'
import type { ClientType, Session, User } from '../../api/types'

export interface SignupInput {
  name: string
  phone: string
  email?: string
  password: string
  client_type: ClientType
  address?: string
  whatsapp_opt_in?: boolean
}

export const authApi = {
  login: (login: string, password: string) =>
    api<Session>('/auth/login', { method: 'POST', body: { login, password } }),
  signup: (user: SignupInput) => api<Session>('/auth/signup', { method: 'POST', body: { user } }),
  me: () => api<{ user: User }>('/auth/me'),
}
