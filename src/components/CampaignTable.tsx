import { Check, Filter, MoreHorizontal, Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Campaign } from '../api/types'
import { fmtDate } from '../lib/format'
import { Empty } from './States'

const STATUSES = ['All', 'Sent', 'Scheduled', 'Failed'] as const

export function CampaignTable({
  campaigns, onResend, onCancel, title = 'Recent Campaigns & Triggers', allStatuses = false,
}: {
  campaigns: Campaign[]
  onResend: (segmentId: string) => void
  onCancel?: (c: Campaign) => void
  title?: string
  allStatuses?: boolean
}) {
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<string>('All')
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const statuses = allStatuses ? [...STATUSES, 'Sending', 'Cancelled'] : [...STATUSES]

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    return campaigns.filter((c) =>
      (status === 'All' || c.status === status) &&
      (!s || c.code.toLowerCase().includes(s) || c.segmentName.toLowerCase().includes(s) || c.title.toLowerCase().includes(s)))
  }, [campaigns, q, status])

  const toggle = (id: string) => setChecked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n })

  return (
    <section className="bg-white border border-[#EDEDEF] rounded-[24px] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-base font-semibold text-[#1C1C1E]">{title}</h2>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search category or title"
              className="pl-8 pr-3 py-1.5 rounded-full bg-[#F8F8FA] border border-[#EDEDEF] text-xs text-[#1C1C1E] placeholder-[#8E8E93] focus:outline-none focus:border-[#F25B34]"
            />
          </div>
          <button
            type="button"
            onClick={() => setStatus((s) => statuses[(statuses.indexOf(s) + 1) % statuses.length])}
            className="px-3 py-1.5 rounded-full bg-[#F8F8FA] hover:bg-[#EFEFF3] border border-[#EDEDEF] text-xs font-semibold text-[#1C1C1E] flex items-center gap-1.5 cursor-pointer"
          >
            <span>Filter: {status}</span>
            <Filter className="w-3.5 h-3.5 text-[#71717A]" />
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <Empty text={campaigns.length === 0 ? 'No campaigns yet. Send your first notification to see it here.' : 'No campaigns match your filters.'} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8F8FA] text-[11px] font-semibold text-[#71717A]">
                <th className="py-2.5 pl-3 pr-2 rounded-l-xl w-9" />
                <th className="py-2.5 px-3">Campaign ID</th>
                <th className="py-2.5 px-3">Category &amp; Ad Title</th>
                <th className="py-2.5 px-3">Reach</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 pr-3 pl-2 rounded-r-xl text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F1F4] text-xs">
              {rows.map((c) => (
                <tr key={c.id} className="hover:bg-[#FAFAFC] transition-colors">
                  <td className="py-3 pl-3 pr-2">
                    <button
                      type="button" onClick={() => toggle(c.id)}
                      className={`w-4 h-4 rounded-md border flex items-center justify-center cursor-pointer ${checked.has(c.id) ? 'bg-[#1C1C1E] border-[#1C1C1E] text-white' : 'bg-white border-[#D4D4D8]'}`}
                    >
                      {checked.has(c.id) && <Check className="w-3 h-3" />}
                    </button>
                  </td>
                  <td className="py-3 px-3 font-medium text-[#1C1C1E] whitespace-nowrap">{c.code}</td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2.5">
                      <span className="px-2 py-0.5 rounded-lg bg-[#F5F5F7] border border-[#E6E6EA] text-[10px] font-bold text-[#1C1C1E]">{c.segmentName}</span>
                      <span className="font-medium text-[#1C1C1E] truncate max-w-[220px]">{c.title}</span>
                    </div>
                  </td>
                  <td className="py-3 px-3 font-semibold text-[#1C1C1E] whitespace-nowrap">
                    {c.status === 'Sent' || c.status === 'Failed' ? (
                      <>
                        {c.deliveredPercent ?? 0}% <span className="text-[#71717A] font-normal">delivered · targeted {c.reachPercent}% of audience</span>
                      </>
                    ) : (
                      <>
                        {c.reachPercent}% <span className="text-[#71717A] font-normal">of audience · {c.targetPercent}% of users</span>
                      </>
                    )}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <span className={`w-1.5 h-1.5 rounded-full ${c.status === 'Sent' ? 'bg-[#10B981]' : c.status === 'Scheduled' || c.status === 'Sending' ? 'bg-[#F59E0B]' : c.status === 'Cancelled' ? 'bg-[#A1A1AA]' : 'bg-[#EF4444]'}`} />
                      {c.status}
                      {c.status === 'Failed' && c.error && <span className="text-[#EF4444] font-normal">· {c.error}</span>}
                      {c.openRate !== null && c.status === 'Sent' && <span className="text-[#71717A] font-normal">· {c.openRate}% read</span>}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-[#71717A] whitespace-nowrap">{fmtDate(c.sentAt || c.scheduledFor || c.createdAt)}</td>
                  <td className="py-3 pr-3 pl-2 text-right whitespace-nowrap">
                    {c.status === 'Scheduled' && onCancel && (
                      <button type="button" onClick={() => onCancel(c)} title="Cancel scheduled campaign" className="p-1 rounded-lg hover:bg-[#F1F1F4] text-[#71717A] hover:text-[#EF4444] cursor-pointer">
                        <X className="w-4 h-4" />
                      </button>
                    )}
                    <button type="button" onClick={() => onResend(c.segmentId)} title="Send another to this audience" className="p-1 rounded-lg hover:bg-[#F1F1F4] text-[#71717A] hover:text-[#1C1C1E] cursor-pointer">
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
