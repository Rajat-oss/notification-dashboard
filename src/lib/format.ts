export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })
}

export function greeting(): string {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export const SCREENS = [
  'notifications', 'orders', 'wallet', 'my-coupons', 'payment-history', 'pay',
  'profile', 'complete-profile', 'mall-product', 'reward-product', 'security-settings',
] as const

export function changeBadge(v: number | null | undefined) {
  if (v === null || v === undefined) return null
  return { up: v >= 0, text: `${v >= 0 ? '↑' : '↓'} ${Math.abs(v)}%` }
}

export const pctText = (n: number | null | undefined) => `${n ?? 0}%`
