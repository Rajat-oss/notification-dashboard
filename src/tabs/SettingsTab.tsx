import { Loader2, Save } from 'lucide-react'
import { useEffect, useState } from 'react'
import { notifApi } from '../api/client'
import { CATEGORIES, type Settings } from '../api/types'
import { ErrorBox, Loading } from '../components/States'
import { fmtDate } from '../lib/format'
import { useLoad } from '../lib/useLoad'
import { Card, Toggle, darkBtn, fieldCls, labelCls } from './shared'

const CAT_HELP: Record<string, string> = {
  orders: 'Order, shipping, return and refund updates',
  bills: 'Bill due reminders and BBPS payment status',
  rewards: 'CI Points, cashback, vouchers and referral bonuses',
  deals: 'Promotional campaigns and Mall offers',
  system: 'Support replies and account notices',
}

export function SettingsTab({ notify }: { notify: (m: string) => void }) {
  const { data, error, loading, reload } = useLoad(() => notifApi.settings())
  const [s, setS] = useState<Settings | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (data) setS(data.settings) }, [data])

  if (loading && !data) return <Loading />
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />
  if (!s) return null

  const save = async () => {
    setBusy(true)
    try {
      const { settings } = await notifApi.updateSettings({
        pushEnabled: s.pushEnabled, dailyReachCapPercent: s.dailyReachCapPercent, perUserDailyPromoCap: s.perUserDailyPromoCap,
        quietHours: s.quietHours, categories: s.categories,
      })
      setS(settings)
      notify('Notification settings saved.')
    } catch (e) { notify((e as Error).message) } finally { setBusy(false) }
  }
  const num = (v: string) => Math.max(0, Math.floor(Number(v) || 0))

  return (
    <div className="space-y-5">
      <Card className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#1C1C1E]">Settings</h2>
            <p className="text-xs text-[#71717A] mt-0.5">Frequency caps, quiet hours and per-category delivery controls.{s.updatedAt && ` Last updated ${fmtDate(s.updatedAt)}${s.updatedBy ? ` by ${s.updatedBy}` : ''}.`}</p>
          </div>
          <button type="button" disabled={busy} onClick={save} className={darkBtn}>
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}Save changes
          </button>
        </div>

        <div className="rounded-2xl bg-[#F8F8FA] border border-[#EDEDEF] p-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-[#1C1C1E]">Push delivery</div>
            <div className="text-xs text-[#71717A] mt-0.5">Master switch for OS push (Expo). In-app notifications are unaffected.</div>
          </div>
          <Toggle on={s.pushEnabled} onChange={(v) => setS({ ...s, pushEnabled: v })} label="Push delivery" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Daily reach cap (% of all users)</label>
            <input type="number" min={1} max={100} value={s.dailyReachCapPercent} onChange={(e) => setS({ ...s, dailyReachCapPercent: Math.min(100, Math.max(1, num(e.target.value))) })} className={fieldCls} />
            <p className="text-[11px] text-[#71717A] mt-1">Campaigns together may reach at most this % of all users per day.</p>
          </div>
          <div>
            <label className={labelCls}>Promotional notifications per user / day</label>
            <input type="number" min={0} value={s.perUserDailyPromoCap} onChange={(e) => setS({ ...s, perUserDailyPromoCap: num(e.target.value) })} className={fieldCls} />
            <p className="text-[11px] text-[#71717A] mt-1">Users over this limit are skipped for promotional sends.</p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F8F8FA] border border-[#EDEDEF] p-4 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-[#1C1C1E]">Quiet hours (IST)</div>
              <div className="text-xs text-[#71717A] mt-0.5">OS push is held back during this window; notifications still appear in-app.</div>
            </div>
            <Toggle on={s.quietHours.enabled} onChange={(v) => setS({ ...s, quietHours: { ...s.quietHours, enabled: v } })} label="Quiet hours" />
          </div>
          {s.quietHours.enabled && (
            <div className="grid grid-cols-2 gap-4 max-w-md">
              <div><label className={labelCls}>From</label><input type="time" value={s.quietHours.start} onChange={(e) => setS({ ...s, quietHours: { ...s.quietHours, start: e.target.value } })} className={fieldCls} /></div>
              <div><label className={labelCls}>To</label><input type="time" value={s.quietHours.end} onChange={(e) => setS({ ...s, quietHours: { ...s.quietHours, end: e.target.value } })} className={fieldCls} /></div>
            </div>
          )}
        </div>
      </Card>

      <Card className="space-y-3">
        <h3 className="text-sm font-semibold text-[#1C1C1E]">Notification categories</h3>
        <p className="text-xs text-[#71717A]">Turn a category off to stop the app from creating those notifications for everyone.</p>
        <div className="divide-y divide-[#F1F1F4]">
          {CATEGORIES.map((c) => (
            <div key={c} className="py-3 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[#1C1C1E] capitalize">{c}</div>
                <div className="text-xs text-[#71717A]">{CAT_HELP[c]}</div>
              </div>
              <Toggle on={s.categories[c]} onChange={(v) => setS({ ...s, categories: { ...s.categories, [c]: v } })} label={c} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
