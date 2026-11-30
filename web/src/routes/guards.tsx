import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import type { Role } from '../api/types'
import { useAuth } from '../features/auth/AuthContext'

function Splash() {
  return (
    <div role="status" className="flex min-h-dvh items-center justify-center text-muted">
      Chargement…
    </div>
  )
}

export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <Splash />
  if (!user) return <Navigate to="/connexion" replace />
  if (user.role !== role) return <Navigate to={user.role === 'butcher' ? '/boucher' : '/'} replace />
  return children
}

export function GuestOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <Splash />
  if (user) return <Navigate to={user.role === 'butcher' ? '/boucher' : '/'} replace />
  return children
}
