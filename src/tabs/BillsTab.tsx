import { Receipt, RefreshCw, Send } from 'lucide-react'
import { notifApi } from '../api/client'
import type { BillsOverview } from '../api/types'
import { CampaignTable } from '../components/CampaignTable'
import { Empty, ErrorBox, Loading } from '../components/States'
import { useLoad } from '../lib/useLoad'
import { Card, softBtn } from './shared'

export function BillsTab({
  bills, loading, error, reload, onSend, onResend, notify, version,
}: {
  bills: BillsOverview | null; loading: boolean; error: string | null; reload: () => void
  onSend: (bucketId: string) => void; onResend: (segmentId: string) => void
  notify: (m: string) => void; version: number
}) {
  const camps = useLoad(() => notifApi.campaigns({ kind: 'bills', limit: 100 }), [version])

  const cancel = async (id: string) => {
    if (!window.confirm('Cancel this scheduled reminder?')) return
    try { await notifApi.cancelCampaign(id); notify('Scheduled reminder cancelled.'); void camps.reload() }
    catch (e) { notify((e as Error).message) }
  }

  if (loading && !bills) return <Loading />
  if (error && !bills) return <ErrorBox message={error} onRetry={reload} />
  if (!bills) return null
  const tracked = bills.trackedPercentOfUsers > 0
  const unpaid = bills.buckets.find((b) => b.id === 'bills:unpaid')
  const detail = bills.buckets.filter((b) => b.id !== 'bills:unpaid')

  return (
    <div className="space-y-5">
      <Card className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#1C1C1E]">Unpaid Bills</h2>
            <p className="text-xs text-[#71717A] mt-0.5">
              Based on users who were sent a bill-due reminder in the last {bills.windowDays} days and have not made a successful bill payment since.
            </p>
          </div>
          <button type="button" onClick={reload} className={softBtn}><RefreshCw className="w-3.5 h-3.5" />Refresh</button>
        </div>

        {!tracked ? (
          <Empty text="No bills are being tracked yet. The audience appears once users are sent a bill-due reminder and haven't paid since." />
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7 rounded-[20px] bg-[#F8F8FA] border border-[#EDEDEF] p-5">
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-xs font-medium text-[#71717A]">Haven’t paid their bill</div>
                  <div className="text-[44px] font-bold tracking-tight text-[#F25B34] leading-none mt-1">{bills.unpaidPercent}%</div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-medium text-[#71717A]">Paid</div>
                  <div className="text-2xl font-bold text-[#10B981] leading-none mt-1">{bills.paidPercent}%</div>
                </div>
              </div>
              <div className="mt-4 h-4 w-full rounded-full striped-track overflow-hidden flex">
                <div style={{ width: `${bills.unpaidPercent}%` }} className="h-full striped-coral" />
                <div style={{ width: `${bills.paidPercent}%` }} className="h-full bg-[#1C1C1E]" />
              </div>
              <div className="mt-2 flex items-center gap-4 text-[11px] text-[#71717A]">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-xs bg-[#F25B34]" />Unpaid</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-xs bg-[#1C1C1E]" />Paid</span>
                <span className="ml-auto">of users with a tracked bill</span>
              </div>
            </div>
            <div className="xl:col-span-5 grid grid-cols-2 gap-3.5">
              <div className="rounded-[20px] bg-[#F8F8FA] border border-[#EDEDEF] p-4 flex flex-col justify-between min-h-[120px]">
                <span className="text-xs font-medium text-[#71717A]">Users with a tracked bill</span>
                <div><div className="text-2xl font-bold text-[#1C1C1E]">{bills.trackedPercentOfUsers}%</div><div className="text-[11px] text-[#71717A] mt-1">of all users</div></div>
              </div>
              <div className="rounded-[20px] bg-[#F8F8FA] border border-[#EDEDEF] p-4 flex flex-col justify-between min-h-[120px]">
                <span className="text-xs font-medium text-[#71717A]">Unpaid &amp; push-ready</span>
                <div><div className="text-2xl font-bold text-[#1C1C1E]">{bills.unpaidReachPercent}%</div><div className="text-[11px] text-[#71717A] mt-1">of unpaid can get a push</div></div>
              </div>
              <button
                type="button" disabled={!unpaid?.hasAudience} onClick={() => onSend('bills:unpaid')}
                className="col-span-2 h-11 rounded-full bg-[#1C1C1E] hover:bg-[#2C2C2E] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              ><Send className="w-3.5 h-3.5" />Remind all {bills.unpaidPercent}% unpaid</button>
            </div>
          </div>
        )}
      </Card>

      {tracked && (
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#F8F8FA] border border-[#EDEDEF] flex items-center justify-center text-[#1C1C1E]"><Receipt className="w-3.5 h-3.5" /></div>
            <h3 className="text-sm font-semibold text-[#1C1C1E]">How long they’ve been unpaid</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {detail.map((b) => (
              <div key={b.id} className="rounded-[20px] bg-[#F8F8FA] border border-[#EDEDEF] p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <h4 className="text-sm font-bold text-[#1C1C1E]">{b.label.replace('Unpaid · ', '')}</h4>
                  <span className="text-2xl font-bold text-[#F25B34]">{b.percent}%</span>
                </div>
                <div className="space-y-2">
                  <div className="h-2 w-full rounded-full bg-[#E6E6EA] overflow-hidden"><div style={{ width: `${Math.min(100, b.percent)}%` }} className="h-full rounded-full bg-[#1C1C1E]" /></div>
                  <div className="flex items-center justify-between text-xs text-[#71717A]">
                    <span>{b.percent}% of tracked users</span><span>{b.reachPercent}% push-ready</span>
                  </div>
                </div>
                <button
                  type="button" disabled={!b.hasAudience} onClick={() => onSend(b.id)}
                  className="self-end px-3.5 py-1.5 rounded-full bg-[#1C1C1E] hover:bg-[#2C2C2E] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                ><Send className="w-3 h-3" />{b.hasAudience ? 'Send reminder' : 'No one here'}</button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {camps.loading && !camps.data ? <Loading /> : camps.error && !camps.data ? <ErrorBox message={camps.error} onRetry={camps.reload} /> : (
        <CampaignTable title="Recent Bill Reminder Campaigns" allStatuses campaigns={camps.data?.campaigns ?? []} onResend={onResend} onCancel={(c) => void cancel(c.id)} />
      )}
    </div>
  )
}
