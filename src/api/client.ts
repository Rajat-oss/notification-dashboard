import type { AdminUser, Analytics, BillsOverview, Campaign, Overview, Segment, Settings, Template } from './types'

export const API_BASE = (import.meta.env.VITE_API_BASE || '/api/admin').replace(/\/$/, '')
const TOKEN_KEY = 'cikka-notify-token'

export const tokenStore = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  set: (t: string) => sessionStorage.setItem(TOKEN_KEY, t),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) { super(message); this.status = status }
}

let onAuthLost: () => void = () => {}
export function setAuthLostHandler(fn: () => void) { onAuthLost = fn }

async function request<T>(path: string, opts: { method?: string; body?: unknown; auth?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
  const token = tokenStore.get()
  if (opts.auth !== false && token) headers.Authorization = `Bearer ${token}`
  let res: Response
  try {
    res = await fetch(API_BASE + path, {
      method: opts.method || 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      cache: 'no-store',
    })
  } catch {
    throw new ApiError(0, 'Network error — is the backend reachable?')
  }
  const text = await res.text()
  let data: unknown
  try { data = text ? JSON.parse(text) : undefined } catch { data = undefined }
  if (!res.ok) {
    const msg = (data as { error?: string } | undefined)?.error || `Request failed (${res.status})`
    if (res.status === 401 && opts.auth !== false) onAuthLost()
    throw new ApiError(res.status, msg)
  }
  return data as T
}

const qs = (p: Record<string, string | number | undefined>) => {
  const s = new URLSearchParams()
  for (const [k, v] of Object.entries(p)) if (v !== undefined && v !== '' && v !== 'All') s.set(k, String(v))
  const r = s.toString()
  return r ? `?${r}` : ''
}

export const authApi = {
  login: (email: string, password: string) =>
    request<{ token: string; user: AdminUser }>('/auth/login', { method: 'POST', body: { email, password }, auth: false }),
  me: () => request<{ admin: AdminUser & { isActive: boolean } }>('/auth/me'),
}

export const notifApi = {
  overview: () => request<Overview>('/notifications/overview'),
  audience: () => request<{ segments: Segment[] }>('/notifications/audience'),
  bills: () => request<BillsOverview>('/notifications/bills'),
  templates: () => request<{ templates: Template[] }>('/notifications/templates'),
  updateTemplate: (key: string, patch: Partial<Pick<Template, 'title' | 'body' | 'screen' | 'actionLabel' | 'enabled'>>) =>
    request<{ template: Template }>(`/notifications/templates/${encodeURIComponent(key)}`, { method: 'PUT', body: patch }),
  resetTemplate: (key: string) =>
    request<{ template: Template }>(`/notifications/templates/${encodeURIComponent(key)}/reset`, { method: 'POST' }),
  previewTemplate: (key: string, body: { title?: string; body?: string }) =>
    request<{ title: string; body: string; unresolved: string[] }>(`/notifications/templates/${encodeURIComponent(key)}/preview`, { method: 'POST', body }),
  settings: () => request<{ settings: Settings }>('/notifications/settings'),
  updateSettings: (s: Partial<Settings>) => request<{ settings: Settings }>('/notifications/settings', { method: 'PUT', body: s }),
  campaigns: (f: { status?: string; q?: string; limit?: number; kind?: 'bills' | 'ads' } = {}) =>
    request<{ campaigns: Campaign[] }>(`/notifications/campaigns${qs(f)}`),
  createCampaign: (b: { segmentId: string; title: string; body: string; screen?: string; imageUrl?: string; reachPercent?: number; scheduledFor?: string }) =>
    request<{ campaign: Campaign }>('/notifications/campaigns', { method: 'POST', body: b }),
  cancelCampaign: (id: string) => request<{ campaign: Campaign }>(`/notifications/campaigns/${id}/cancel`, { method: 'POST' }),
  analytics: (days = 30) => request<Analytics>(`/notifications/analytics${qs({ days })}`),
}
