import { Megaphone, RefreshCw, TrendingDown, TrendingUp } from 'lucide-react'
import { notifApi } from '../api/client'
import { CampaignTable } from '../components/CampaignTable'
import { Empty, ErrorBox, Loading } from '../components/States'
import { useLoad } from '../lib/useLoad'
import { Card, softBtn } from './shared'

export function AdsTab({ onCustomize, onWinBack, onResend, notify, version }: {
  onCustomize: (segmentId: string) => void; onWinBack: (segmentId: string) => void; onResend: (segmentId: string) => void
  notify: (m: string) => void; version: number
}) {
  const aud = useLoad(() => notifApi.audience(), [version])
  const camps = useLoad(() => notifApi.campaigns({ kind: 'ads', limit: 100 }), [version])

  const cancel = async (id: string) => {
    if (!window.confirm('Cancel this scheduled ad?')) return
    try { await notifApi.cancelCampaign(id); notify('Scheduled ad cancelled.'); void camps.reload() }
    catch (e) { notify((e as Error).message) }
  }

  if (aud.loading && !aud.data) return <Loading />
  if (aud.error && !aud.data) return <ErrorBox message={aud.error} onRetry={aud.reload} />
  const segments = aud.data?.segments ?? []

  return (
    <div className="space-y-5">
      <Card className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F8F8FA] border border-[#EDEDEF] flex items-center justify-center text-[#1C1C1E]"><Megaphone className="w-4 h-4" /></div>
            <div>
              <h2 className="text-lg font-bold text-[#1C1C1E]">Cikka Mall Ads</h2>
              <p className="text-xs text-[#71717A] mt-0.5">See what % of active shoppers are interested in each category, then send a customised ad to only that audience. Interest = browsed, wishlisted or bought in the last 30 days.</p>
            </div>
          </div>
          <button type="button" onClick={() => void aud.reload()} className={softBtn}><RefreshCw className="w-3.5 h-3.5" />Refresh</button>
        </div>

        {segments.length === 0 ? <Empty text="No category interest yet. Categories appear once shoppers browse, wishlist or buy in Cikka Mall (needs the updated app)." /> : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {segments.map((cat) => (
              <div key={cat.id} className="rounded-[20px] bg-[#F8F8FA] border border-[#EDEDEF] p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="px-2 py-0.5 rounded-md bg-white border border-[#E6E6EA] text-[10px] font-bold text-[#1C1C1E]">{cat.tag}</span>
                    <h3 className="text-sm font-bold text-[#1C1C1E] mt-2">{cat.name}</h3>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-[#F25B34] leading-none">{cat.percent}%</div>
                    <div className="text-[10px] text-[#71717A] mt-1">interested</div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="h-2 w-full rounded-full bg-[#E6E6EA] overflow-hidden"><div style={{ width: `${Math.min(100, cat.percent)}%` }} className="h-full rounded-full bg-[#1C1C1E]" /></div>
                  <div className="pt-1">
                    <div className="flex h-2 w-full rounded-full overflow-hidden bg-[#E6E6EA]" title="Of the interested audience">
                      <div style={{ width: `${Math.min(100, cat.browsedOnlyPercent)}%` }} className="h-full striped-coral" />
                      <div style={{ width: `${Math.min(100, cat.buyerPercent)}%` }} className="h-full bg-[#10B981]" />
                    </div>
                    <div className="flex items-center justify-between text-[11px] mt-1.5">
                      <span className="flex items-center gap-1.5 text-[#71717A]"><span className="w-2 h-2 rounded-xs bg-[#F25B34]" />Browsed, not bought <b className="text-[#1C1C1E]">{cat.browsedOnlyPercent}%</b></span>
                      <span className="flex items-center gap-1.5 text-[#71717A]"><span className="w-2 h-2 rounded-xs bg-[#10B981]" />Bought <b className="text-[#1C1C1E]">{cat.buyerPercent}%</b></span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#71717A]">
                    <span>{cat.reachPercent}% push-ready</span>
                    <span className={`flex items-center gap-1 font-semibold ${cat.growth >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'}`}>
                      {cat.growth >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}{cat.growth >= 0 ? '+' : ''}{cat.growth}% vs last 30d
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#E6E6EA]">
                  <span className="text-[11px] font-semibold text-[#10B981]">Avg CTR {cat.avgCtr}%</span>
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => onWinBack(cat.id)} disabled={cat.browsedOnlyPercent <= 0} title="Target people who browsed this category but never bought" className="px-3 py-1.5 rounded-full bg-white border border-[#E6E6EA] hover:bg-[#F1F1F4] disabled:opacity-50 text-[#1C1C1E] text-xs font-semibold cursor-pointer">
                      Win back browsers
                    </button>
                    <button type="button" onClick={() => onCustomize(cat.id)} className="px-3.5 py-1.5 rounded-full bg-[#1C1C1E] hover:bg-[#2C2C2E] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                      <Megaphone className="w-3 h-3" />Customize ad
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {camps.loading && !camps.data ? <Loading /> : camps.error && !camps.data ? <ErrorBox message={camps.error} onRetry={camps.reload} /> : (
        <CampaignTable title="Recent Mall Ad Campaigns" allStatuses campaigns={camps.data?.campaigns ?? []} onResend={onResend} onCancel={(c) => void cancel(c.id)} />
      )}
    </div>
  )
}
