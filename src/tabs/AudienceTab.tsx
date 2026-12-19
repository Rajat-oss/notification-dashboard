import { RefreshCw, Send } from 'lucide-react'
import { notifApi } from '../api/client'
import { Empty, ErrorBox, Loading } from '../components/States'
import { useLoad } from '../lib/useLoad'
import { Card, softBtn } from './shared'

export function AudienceTab({ onSend, version }: { onSend: (segmentId: string) => void; version: number }) {
  const { data, error, loading, reload } = useLoad(() => notifApi.audience(), [version])
  if (loading && !data) return <Loading />
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />
  const segments = data?.segments ?? []
  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#1C1C1E]">Category Interest Breakdown (%)</h2>
          <p className="text-xs text-[#71717A] mt-0.5">Share of active shoppers interested in each category (browsed, wishlisted or bought in the last 30 days). Target a category directly, or just the people who browsed and never bought.</p>
        </div>
        <button type="button" onClick={() => void reload()} className={softBtn}><RefreshCw className="w-3.5 h-3.5" />Refresh Segments</button>
      </div>
      {segments.length === 0 ? <Empty text="No category interest data yet. Segments appear once shoppers browse, wishlist or buy in Cikka Mall (needs the updated app)." /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {segments.map((cat) => (
            <div key={cat.id} className="rounded-[20px] bg-[#F8F8FA] border border-[#EDEDEF] p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="px-2 py-0.5 rounded-md bg-white border border-[#E6E6EA] text-[10px] font-bold text-[#1C1C1E]">{cat.tag}</span>
                  <h3 className="text-sm font-bold text-[#1C1C1E] mt-2">{cat.name}</h3>
                </div>
                <span className="text-2xl font-bold text-[#F25B34]">{cat.percent}%</span>
              </div>
              <div className="space-y-2">
                <div className="h-2 w-full rounded-full bg-[#E6E6EA] overflow-hidden">
                  <div style={{ width: `${Math.min(100, cat.percent)}%` }} className="h-full rounded-full bg-[#1C1C1E]" />
                </div>
                <div className="flex items-center justify-between text-xs text-[#71717A]">
                  <span>{cat.browsedOnlyPercent}% browsed, not bought · {cat.buyerPercent}% bought</span>
                  <span>{cat.reachPercent}% push-ready</span>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#E6E6EA]">
                <span className="text-[11px] font-semibold text-[#10B981]">Avg CTR {cat.avgCtr}%</span>
                <button type="button" onClick={() => onSend(cat.id)} className="px-3.5 py-1.5 rounded-full bg-[#1C1C1E] hover:bg-[#2C2C2E] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                  <Send className="w-3 h-3" />Send Ad
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}
