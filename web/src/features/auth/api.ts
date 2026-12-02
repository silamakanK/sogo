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

export interface GoogleProfile {
  name: string
  email: string
}

export type GoogleResult = Session | { needs_signup: true; signup_token: string; profile: GoogleProfile }

export interface GoogleSignupInput {
  name: string
  phone: string
  client_type: ClientType
  address?: string
  whatsapp_opt_in?: boolean
}

export const authApi = {
  google: (credential: string) => api<GoogleResult>('/auth/google', { method: 'POST', body: { credential } }),
  googleSignup: (signupToken: string, user: GoogleSignupInput) =>
    api<Session>('/auth/google/signup', { method: 'POST', body: { signup_token: signupToken, user } }),
  login: (login: string, password: string) =>
    api<Session>('/auth/login', { method: 'POST', body: { login, password } }),
  signup: (user: SignupInput) => api<Session>('/auth/signup', { method: 'POST', body: { user } }),
  me: () => api<{ user: User }>('/auth/me'),
}
