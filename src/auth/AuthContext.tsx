import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { authApi, setAuthLostHandler, tokenStore } from '../api/client'
import type { AdminUser } from '../api/types'

type Ctx = {
  user: AdminUser | null
  status: 'loading' | 'authed' | 'anon'
  reason: string | null
  login: (email: string, password: string) => Promise<void>
  logout: (reason?: string) => void
}
const AuthCtx = createContext<Ctx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null)
  const [status, setStatus] = useState<Ctx['status']>(tokenStore.get() ? 'loading' : 'anon')
  const [reason, setReason] = useState<string | null>(null)

  const logout = useCallback((why?: string) => {
    tokenStore.clear()
    setUser(null)
    setStatus('anon')
    setReason(why ?? null)
  }, [])

  useEffect(() => { setAuthLostHandler(() => logout('Your session expired. Please sign in again.')) }, [logout])

  useEffect(() => {
    if (!tokenStore.get()) return
    let alive = true
    authApi.me()
      .then(({ admin }) => { if (alive) { setUser(admin); setStatus('authed') } })
      .catch(() => { if (alive) logout() })
    return () => { alive = false }
  }, [logout])

  const login = useCallback(async (email: string, password: string) => {
    const r = await authApi.login(email, password)
    tokenStore.set(r.token)
    setReason(null)
    setUser(r.user)
    setStatus('authed')
  }, [])

  const v = useMemo(() => ({ user, status, reason, login, logout }), [user, status, reason, login, logout])
  return <AuthCtx.Provider value={v}>{children}</AuthCtx.Provider>
}

export function useAuth() {
  const c = useContext(AuthCtx)
  if (!c) throw new Error('useAuth outside AuthProvider')
  return c
}
