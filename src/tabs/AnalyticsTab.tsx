import { useState } from 'react'
import { notifApi } from '../api/client'
import { Empty, ErrorBox, Loading } from '../components/States'
import { useLoad } from '../lib/useLoad'
import { Card } from './shared'

const RANGES = [7, 30, 90]

function Bar({ label, share, readRate }: { label: string; share: number; readRate: number }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-[#1C1C1E] truncate capitalize">{label}</span>
        <span className="text-[#71717A] whitespace-nowrap ml-3">{share}% of volume · <span className="text-[#10B981] font-semibold">{readRate}% read</span></span>
      </div>
      <div className="h-2.5 rounded-full striped-track overflow-hidden relative">
        <div style={{ width: `${Math.min(100, share)}%` }} className="absolute inset-y-0 left-0 rounded-full bg-[#F25B34]" />
        <div style={{ width: `${Math.min(100, (share * readRate) / 100)}%` }} className="absolute inset-y-0 left-0 rounded-full bg-[#1C1C1E]" />
      </div>
    </div>
  )
}

export function AnalyticsTab({ version }: { version: number }) {
  const [days, setDays] = useState(30)
  const { data, error, loading, reload } = useLoad(() => notifApi.analytics(days), [days, version])
  if (loading && !data) return <Loading />
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />
  const cats = data?.byCategory ?? []
  const tpls = data?.byTemplate ?? []
  const daily = data?.daily ?? []
  const maxDay = Math.max(1, ...daily.map((d) => d.reachedPercent))

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#1C1C1E]">Analytics</h2>
            <p className="text-xs text-[#71717A] mt-0.5">Share of users reached and read rates across the Cikka app.</p>
          </div>
          <div className="bg-[#F8F8FA] border border-[#EDEDEF] rounded-full p-1 flex gap-1">
            {RANGES.map((r) => (
              <button key={r} type="button" onClick={() => setDays(r)} className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${days === r ? 'bg-[#1C1C1E] text-white' : 'text-[#71717A]'}`}>{r}D</button>
            ))}
          </div>
        </div>
        <div className="mt-3 flex items-center gap-4 text-[11px] text-[#71717A]">
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-xs bg-[#F25B34]" />% of users reached</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-xs bg-[#1C1C1E]" />% read</span>
        </div>
        {daily.length === 0 ? <Empty text="No notifications in this period." /> : (
          <div className="mt-5 flex items-end gap-1 h-[160px]">
            {daily.map((d) => (
              <div key={d.date} className="flex-1 flex flex-col items-center justify-end gap-1 group min-w-0" title={`${d.date}: ${d.reachedPercent}% of users reached, ${d.readRate}% read`}>
                <div className="w-full max-w-[18px] flex flex-col justify-end h-[140px]">
                  <div style={{ height: `${(d.reachedPercent / maxDay) * 100}%`, minHeight: d.reachedPercent ? 3 : 0 }} className="w-full rounded-t-md striped-coral relative">
                    <div style={{ height: `${d.readRate}%` }} className="absolute bottom-0 inset-x-0 bg-[#1C1C1E]" />
                  </div>
                </div>
                <span className="text-[9px] text-[#71717A] truncate">{d.date.slice(5)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card className="space-y-4">
          <h3 className="text-sm font-semibold text-[#1C1C1E]">By category</h3>
          {cats.length === 0 ? <Empty text="No data yet." /> : cats.map((c) => <Bar key={c.category} label={c.category} share={c.sharePercent} readRate={c.readRate} />)}
        </Card>
        <Card className="space-y-4">
          <h3 className="text-sm font-semibold text-[#1C1C1E]">By template</h3>
          {tpls.length === 0 ? <Empty text="No data yet." /> : tpls.map((c) => <Bar key={c.key} label={c.name} share={c.sharePercent} readRate={c.readRate} />)}
        </Card>
      </div>
    </div>
  )
}
