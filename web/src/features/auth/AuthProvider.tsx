import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { tokenStore } from '../../api/client'
import { disconnectCable } from '../../lib/cable'
import { identifyUser } from '../../lib/monitoring'
import type { Session, User } from '../../api/types'
import { authApi } from './api'
import { AuthContext } from './AuthContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [token, setToken] = useState(() => tokenStore.get())

  const me = useQuery({
    queryKey: ['me', token],
    queryFn: async () => {
      try {
        return (await authApi.me()).user
      } catch (error) {
        tokenStore.clear()
        setToken(null)
        throw error
      }
    },
    enabled: Boolean(token),
    retry: false,
    staleTime: Infinity,
  })

  const signIn = useCallback(
    (session: Session) => {
      tokenStore.set(session.token)
      queryClient.setQueryData<User>(['me', session.token], session.user)
      setToken(session.token)
    },
    [queryClient],
  )

  const signOut = useCallback(() => {
    disconnectCable()
    tokenStore.clear()
    queryClient.clear()
    setToken(null)
  }, [queryClient])

  const user = token ? (me.data ?? null) : null
  useEffect(() => identifyUser(user), [user])

  const value = useMemo(
    () => ({
      user,
      loading: Boolean(token) && me.isPending,
      signIn,
      signOut,
    }),
    [user, token, me.isPending, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
