import { createContext, useContext } from 'react'
import type { Session, User } from '../../api/types'

export interface AuthState {
  user: User | null
  loading: boolean
  signIn: (session: Session) => void
  signOut: () => void
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
