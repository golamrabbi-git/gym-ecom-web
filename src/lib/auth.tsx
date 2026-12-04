import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { onSessionExpired, refreshSession, session } from './api'
import { AuthContext, type AuthStatus } from './auth-context'
import { authApi, type RegisterInput } from './endpoints'
import type { User } from './types'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<AuthStatus>(() => (session.wasSignedIn() ? 'loading' : 'anonymous'))
  const [user, setUserState] = useState<User | null>(null)

  const signOutLocally = useCallback(() => {
    session.clear()
    setUserState(null)
    setStatus('anonymous')
    // Drop the signed-in customer's cart and profile; the catalog can stay cached.
    queryClient.removeQueries({ queryKey: ['cart'] })
  }, [queryClient])

  // Restore the session after a reload: swap the refresh cookie for an access token, then load the user.
  useEffect(() => {
    if (!session.wasSignedIn()) return
    let cancelled = false
    refreshSession()
      .then((ok) => {
        if (!ok) throw new Error('Session expired')
        return authApi.me()
      })
      .then(({ user }) => {
        if (cancelled) return
        setUserState(user)
        setStatus('authenticated')
      })
      .catch(() => {
        if (!cancelled) signOutLocally()
      })
    return () => {
      cancelled = true
    }
  }, [signOutLocally])

  useEffect(() => onSessionExpired(signOutLocally), [signOutLocally])

  const signIn = useCallback(({ user, accessToken }: { user: User; accessToken: string }) => {
    session.save({ accessToken })
    setUserState(user)
    setStatus('authenticated')
    return user
  }, [])

  const login = useCallback(
    async (phone: string, password: string) => signIn(await authApi.login(phone, password)),
    [signIn],
  )
  const register = useCallback(async (input: RegisterInput) => signIn(await authApi.register(input)), [signIn])

  const logout = useCallback(() => {
    // Revoke on the server (and clear the cookie) before forgetting the token; ignore failures.
    authApi.logout().catch(() => {})
    signOutLocally()
  }, [signOutLocally])

  const value = useMemo(
    () => ({ status, user, login, register, logout, setUser: setUserState }),
    [status, user, login, register, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
