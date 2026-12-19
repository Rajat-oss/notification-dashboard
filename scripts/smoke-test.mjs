// Run: npm run test:api   (backend must be running). Reads ADMIN_EMAIL / ADMIN_PASSWORD / API_URL from .env.
// Safe: never sends to real users. Settings/templates it changes are restored; its campaign is scheduled then cancelled.
import { readFileSync } from 'node:fs'
const env = { ...Object.fromEntries(readFileSync(new URL('../.env', import.meta.url), 'utf8').split(/\r?\n/).filter((l) => l && !l.startsWith('#') && l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)])), ...process.env }
const B = `${env.API_URL || 'http://127.0.0.1:4000'}/api/admin`
let pass = 0, fail = 0
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  ' + extra}`) }
let token = ''
const call = async (method, path, body, auth = true) => {
  const r = await fetch(B + path, { method, headers: { 'content-type': 'application/json', ...(auth ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined })
  let j = null; try { j = await r.json() } catch {}
  return { s: r.status, j }
}

let r = await call('POST', '/auth/login', { email: env.ADMIN_EMAIL, password: 'definitely-wrong' }, false)
ok('login rejects wrong password', r.s === 401)
r = await call('POST', '/auth/login', { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }, false)
ok('login accepts correct password', r.s === 200 && !!r.j?.token, JSON.stringify(r.j)); token = r.j?.token || ''
if (!token) process.exit(1)
ok('me returns admin', (await call('GET', '/auth/me')).j?.admin?.email === env.ADMIN_EMAIL)
ok('no token => 401', (await call('GET', '/notifications/overview', null, false)).s === 401)

// Percentages only: no response may expose user / notification counts.
const BANNED = new Set(['users', 'reachableUsers', 'totalUsers', 'targetUsers', 'deliveredCount', 'readCount', 'sent'])
const scan = (v, path = '') => {
  if (Array.isArray(v)) return v.flatMap((x, i) => scan(x, `${path}[${i}]`))
  if (v && typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => (BANNED.has(k) ? [`${path}.${k}`] : []).concat(scan(x, `${path}.${k}`)))
  return []
}
const noCounts = (name, j) => { const bad = scan(j); ok(`${name}: no count fields`, bad.length === 0, bad.join(', ')) }
const isPct = (n) => typeof n === 'number' && n >= 0 && n <= 100

r = await call('GET', '/notifications/overview'); ok('overview', r.s === 200 && isPct(r.j.pushReachPercent) && isPct(r.j.quotaUsedPercent) && Array.isArray(r.j.segments), JSON.stringify(r.j).slice(0, 200)); noCounts('overview', r.j)
r = await call('GET', '/notifications/audience'); ok('audience', r.s === 200 && Array.isArray(r.j.segments) && r.j.segments.every((x) => isPct(x.percent) && isPct(x.reachPercent) && isPct(x.buyerPercent) && isPct(x.browsedOnlyPercent) && Math.round((x.buyerPercent + x.browsedOnlyPercent) * 10) / 10 <= 100.2), JSON.stringify(r.j).slice(0, 200)); noCounts('audience', r.j)
r = await call('GET', '/notifications/analytics?days=30'); ok('analytics', r.s === 200 && Array.isArray(r.j.daily) && Array.isArray(r.j.byCategory)); noCounts('analytics', r.j)
r = await call('GET', '/notifications/bills')
ok('bills shape', r.s === 200 && isPct(r.j.unpaidPercent) && isPct(r.j.paidPercent) && isPct(r.j.trackedPercentOfUsers) && isPct(r.j.unpaidReachPercent) && Array.isArray(r.j.buckets) && r.j.buckets.every((b) => isPct(b.percent) && isPct(b.reachPercent) && typeof b.hasAudience === 'boolean'), JSON.stringify(r.j).slice(0, 200))
noCounts('bills', r.j)
for (const kind of ['ads', 'bills']) { r = await call('GET', `/notifications/campaigns?kind=${kind}`); ok(`campaigns kind=${kind} is array`, r.s === 200 && Array.isArray(r.j.campaigns)); noCounts(`campaigns kind=${kind}`, r.j) }

// templates: edit -> preview -> disable -> reset
r = await call('GET', '/notifications/templates'); const tpls = r.j?.templates || []
ok('templates list (>=20)', r.s === 200 && tpls.length >= 20, tpls.length)
const key = 'BILL_PAID'
r = await call('PUT', `/notifications/templates/${key}`, { title: 'Paid {{nope}}', body: 'x' }); ok('rejects unknown variable', r.s === 400)
r = await call('PUT', `/notifications/templates/${key}`, { title: 'Smoke {{biller}}', body: 'Paid ₹{{amount}}' }); ok('edit template', r.s === 200 && r.j.template.isCustomised)
r = await call('POST', `/notifications/templates/${key}/preview`, { title: 'Hi {{biller}}', body: '{{amount}}' }); ok('preview renders sample values', r.s === 200 && !r.j.title.includes('{{'))
r = await call('PUT', `/notifications/templates/${key}`, { enabled: false }); ok('disable template', r.s === 200 && r.j.template.enabled === false)
r = await call('POST', `/notifications/templates/${key}/reset`); ok('reset template', r.s === 200 && !r.j.template.isCustomised && r.j.template.enabled)

// settings: change + restore
const before = (await call('GET', '/notifications/settings')).j?.settings
r = await call('PUT', '/notifications/settings', { dailyReachCapPercent: 40, categories: { deals: false } })
ok('settings update', r.s === 200 && r.j.settings.dailyReachCapPercent === 40 && r.j.settings.categories.deals === false)
r = await call('POST', '/notifications/campaigns', { segmentId: 'all', title: 'Smoke', body: 'x', scheduledFor: new Date(Date.now() + 3600e3).toISOString() })
ok('campaign blocked while Deals category is off', r.s === 409, r.s)
await call('PUT', '/notifications/settings', { dailyReachCapPercent: before.dailyReachCapPercent, categories: before.categories })
ok('settings restored', (await call('GET', '/notifications/settings')).j.settings.dailyReachCapPercent === before.dailyReachCapPercent)

// campaigns: schedule (never sends) -> list -> cancel
r = await call('POST', '/notifications/campaigns', { segmentId: 'all', title: 'Smoke test', body: 'Scheduled, will be cancelled', reachPercent: 50, scheduledFor: new Date(Date.now() + 3600e3).toISOString() })
ok('schedule campaign with reachPercent 50', r.s === 201 && r.j.campaign.status === 'Scheduled' && r.j.campaign.reachPercent === 50, JSON.stringify(r.j)); const id = r.j?.campaign?.id
noCounts('created campaign', r.j)
ok('campaign listed', (await call('GET', '/notifications/campaigns?q=Smoke')).j.campaigns.some((c) => c.id === id))
r = await call('POST', `/notifications/campaigns/${id}/cancel`); ok('cancel campaign', r.s === 200 && r.j.campaign.status === 'Cancelled')
ok('cancel twice => 409', (await call('POST', `/notifications/campaigns/${id}/cancel`)).s === 409)
const future = new Date(Date.now() + 3600e3).toISOString()
ok('reachPercent 0 => 400', (await call('POST', '/notifications/campaigns', { segmentId: 'all', title: 'x', body: 'x', reachPercent: 0, scheduledFor: future })).s === 400)
ok('reachPercent 101 => 400', (await call('POST', '/notifications/campaigns', { segmentId: 'all', title: 'x', body: 'x', reachPercent: 101, scheduledFor: future })).s === 400)
ok('non-https imageUrl => 400', (await call('POST', '/notifications/campaigns', { segmentId: 'all', title: 'x', body: 'x', imageUrl: 'http://example.com/a.png', scheduledFor: future })).s === 400)
ok('unknown segment (nope:browsed) => 404', (await call('POST', '/notifications/campaigns', { segmentId: 'nope:browsed', title: 'Smoke', body: 'x', scheduledFor: new Date(Date.now() + 3600e3).toISOString() })).s === 404)
ok('validation: empty title', (await call('POST', '/notifications/campaigns', { segmentId: 'all', title: '', body: 'x' })).s === 400)

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0)
