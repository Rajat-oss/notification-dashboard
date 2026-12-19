import { useCallback, useState } from 'react'
import {
  ArrowDownLeft, ArrowUpRight, Bell, Calendar, ChevronDown, FileText, LayoutGrid, LogOut,
  Mail, Megaphone, MoreVertical, Plus, Receipt, RefreshCw, Search, Send, Settings, Sparkles, Users, Wifi,
} from 'lucide-react'
import { notifApi } from './api/client'
import type { AudienceOption } from './api/types'
import { useAuth } from './auth/AuthContext'
import { CampaignTable } from './components/CampaignTable'
import { Empty, ErrorBox, Loading } from './components/States'
import { SendNotificationModal, type ModalScope } from './components/SendNotificationModal'
import { changeBadge, greeting } from './lib/format'
import { useLoad } from './lib/useLoad'
import { AnalyticsTab } from './tabs/AnalyticsTab'
import { AdsTab } from './tabs/AdsTab'
import { AudienceTab } from './tabs/AudienceTab'
import { BillsTab } from './tabs/BillsTab'
import { CampaignsTab } from './tabs/CampaignsTab'
import { SettingsTab } from './tabs/SettingsTab'
import { TemplatesTab } from './tabs/TemplatesTab'

type NavTab = 'Overview' | 'Campaigns' | 'Bills' | 'Mall Ads' | 'Audience' | 'Templates' | 'Analytics' | 'Settings'
const TOP_TABS: NavTab[] = ['Overview', 'Campaigns', 'Bills', 'Mall Ads', 'Audience', 'Templates', 'Analytics', 'Settings']

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || 'CK'

function Badge({ v, light = false }: { v: number | null; light?: boolean }) {
  const b = changeBadge(v)
  if (!b) return null
  return (
    <span className={`px-1.5 py-0.5 rounded-full font-semibold ${light ? 'bg-white/20' : b.up ? 'bg-[#ECFDF5] text-[#10B981]' : 'bg-[#FEF2F2] text-[#EF4444]'}`}>{b.text}</span>
  )
}

export default function Dashboard() {
  const { user, logout } = useAuth()
  const [activeTab, setActiveTab] = useState<NavTab>('Overview')
  const [version, setVersion] = useState(0)
  const [modalOpen, setModalOpen] = useState(false)
  const [modalSegmentId, setModalSegmentId] = useState<string | undefined>()
  const [modalScope, setModalScope] = useState<ModalScope>('any')
  const [toast, setToast] = useState<string | null>(null)

  const overview = useLoad(() => notifApi.overview(), [version])
  const o = overview.data
  const audience = useLoad(() => notifApi.audience(), [version])
  const segments = audience.data?.segments ?? o?.segments ?? []
  const bills = useLoad(() => notifApi.bills(), [version])
  const DEFAULT_ADS_CATEGORIES: AudienceOption[] = [
    { id: 'fashion', name: 'Fashion', group: 'ads', percent: 0, reachPercent: 0, buyerPercent: 0, browsedOnlyPercent: 0, sampleTitle: 'New in Fashion', sampleBody: 'Fresh Fashion picks on Cikka Mall — earn CI Points on every order.', hasAudience: false },
    { id: 'electronics', name: 'Electronics', group: 'ads', percent: 0, reachPercent: 0, buyerPercent: 0, browsedOnlyPercent: 0, sampleTitle: 'New in Electronics', sampleBody: 'Fresh Electronics picks on Cikka Mall — earn CI Points on every order.', hasAudience: false },
    { id: 'cosmetics', name: 'Cosmetics', group: 'ads', percent: 0, reachPercent: 0, buyerPercent: 0, browsedOnlyPercent: 0, sampleTitle: 'New in Cosmetics', sampleBody: 'Fresh Cosmetics picks on Cikka Mall — earn CI Points on every order.', hasAudience: false },
    { id: 'shoes', name: 'Shoes', group: 'ads', percent: 0, reachPercent: 0, buyerPercent: 0, browsedOnlyPercent: 0, sampleTitle: 'New in Shoes', sampleBody: 'Fresh Shoes picks on Cikka Mall — earn CI Points on every order.', hasAudience: false },
    { id: 'bags', name: 'Bags', group: 'ads', percent: 0, reachPercent: 0, buyerPercent: 0, browsedOnlyPercent: 0, sampleTitle: 'New in Bags', sampleBody: 'Fresh Bags picks on Cikka Mall — earn CI Points on every order.', hasAudience: false },
    { id: 'watches', name: 'Watches', group: 'ads', percent: 0, reachPercent: 0, buyerPercent: 0, browsedOnlyPercent: 0, sampleTitle: 'New in Watches', sampleBody: 'Fresh Watches picks on Cikka Mall — earn CI Points on every order.', hasAudience: false },
  ]
  const adsAudiences: AudienceOption[] = segments.length > 0
    ? segments.map((c): AudienceOption => ({ id: c.id, name: c.name, group: 'ads', percent: c.percent, reachPercent: c.reachPercent, buyerPercent: c.buyerPercent, browsedOnlyPercent: c.browsedOnlyPercent, sampleTitle: c.sampleAdTitle, sampleBody: c.sampleAdBody, hasAudience: c.status === 'Active' }))
    : DEFAULT_ADS_CATEGORIES

  const audiences: AudienceOption[] = [
    { id: 'all', name: 'All users', group: 'all', percent: null, reachPercent: o?.pushReachPercent ?? null, sampleTitle: '', sampleBody: '', hasAudience: true },
    ...adsAudiences,
    ...(bills.data?.buckets ?? []).map((b): AudienceOption => ({ id: b.id, name: b.label, group: 'bills', percent: b.percent, reachPercent: b.reachPercent, sampleTitle: bills.data!.sampleTitle, sampleBody: bills.data!.sampleBody, hasAudience: b.hasAudience })),
  ]

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3600)
  }, [])
  const refresh = () => setVersion((v) => v + 1)
  const scopeFor = (segmentId?: string): ModalScope => (segmentId?.startsWith('bills:') ? 'bills' : segmentId && segmentId !== 'all' ? 'ads' : 'any')
  const openSend = (segmentId?: string, scope?: ModalScope) => { setModalSegmentId(segmentId); setModalScope(scope ?? scopeFor(segmentId)); setModalOpen(true) }

  const quotaPercent = o ? Math.min(100, Math.round(o.quotaUsedPercent)) : 0
  const topThree = (o?.segments ?? []).slice(0, 3)
  const firstName = (user?.name || 'Admin').split(' ')[0]

  const railItems: { icon: typeof LayoutGrid; tab: NavTab; label: string }[] = [
    { icon: LayoutGrid, tab: 'Overview', label: 'Overview' },
    { icon: Calendar, tab: 'Campaigns', label: 'Scheduled & Campaigns' },
    { icon: Receipt, tab: 'Bills', label: 'Unpaid Bills' },
    { icon: Megaphone, tab: 'Mall Ads', label: 'Mall Ads' },
    { icon: Mail, tab: 'Templates', label: 'Templates' },
    { icon: FileText, tab: 'Analytics', label: 'Analytics' },
    { icon: Users, tab: 'Audience', label: 'Audience Interests' },
    { icon: Settings, tab: 'Settings', label: 'Settings' },
  ]

  return (
    <div className="h-screen overflow-hidden bg-[#F5F5F7] text-[#1C1C1E] flex flex-col">
      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] rounded-full bg-[#1C1C1E] text-white px-5 py-3 text-xs font-semibold shadow-xl flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#10B981]" />
          {toast}
        </div>
      )}

      <header className="w-full shrink-0 px-6 pt-5 pb-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#F25B34] flex items-center justify-center text-white shadow-sm"><Bell className="w-4 h-4" /></div>
          <span className="text-[17px] font-bold tracking-tight text-[#1C1C1E]">Cikka Notify</span>
        </div>

        <nav className="bg-white border border-[#EDEDEF] rounded-full p-1.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] flex items-center gap-1 overflow-x-auto no-scrollbar">
          {TOP_TABS.map((tab) => (
            <button
              key={tab} type="button" onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${activeTab === tab ? 'bg-[#1C1C1E] text-white shadow-xs' : 'text-[#71717A] hover:text-[#1C1C1E]'}`}
            >{tab}</button>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <div className="bg-white border border-[#EDEDEF] rounded-full p-1 flex items-center gap-1 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
            <button type="button" onClick={() => setActiveTab('Campaigns')} title="Search campaigns" className="w-8 h-8 rounded-full hover:bg-[#F5F5F7] flex items-center justify-center text-[#1C1C1E] cursor-pointer"><Search className="w-4 h-4" /></button>
            <button type="button" onClick={() => openSend(undefined, activeTab === 'Bills' ? 'bills' : activeTab === 'Mall Ads' ? 'ads' : 'any')} title="Quick send notification" className="w-8 h-8 rounded-full hover:bg-[#F5F5F7] flex items-center justify-center text-[#1C1C1E] relative cursor-pointer">
              <Bell className="w-4 h-4" /><span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#F25B34]" />
            </button>
            <button type="button" onClick={() => { refresh(); showToast('Dashboard data refreshed.') }} title="Refresh data" className="w-8 h-8 rounded-full hover:bg-[#F5F5F7] flex items-center justify-center text-[#1C1C1E] cursor-pointer"><RefreshCw className="w-4 h-4" /></button>
          </div>

          <div className="bg-white border border-[#EDEDEF] rounded-full pl-1.5 pr-3 py-1 flex items-center gap-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
            <div className="w-8 h-8 rounded-full bg-[#1C1C1E] text-white text-xs font-bold flex items-center justify-center">{initials(user?.name || '')}</div>
            <div className="hidden sm:block leading-tight">
              <div className="text-xs font-semibold text-[#1C1C1E]">{user?.name}</div>
              <div className="text-[10px] text-[#71717A]">{user?.email}</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#71717A]" />
          </div>
        </div>
      </header>

      <div className="flex-1 min-h-0 px-6 pb-6 pt-2 flex gap-5">
        <aside className="hidden lg:flex flex-col justify-between items-center py-1 shrink-0">
          <div />
          <div className="bg-white border border-[#EDEDEF] rounded-full p-1.5 flex flex-col gap-2 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
            {railItems.map((item) => {
              const Icon = item.icon
              return (
                <button
                  key={item.label} type="button" onClick={() => setActiveTab(item.tab)} title={item.label}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${activeTab === item.tab ? 'bg-[#1C1C1E] text-white shadow-xs' : 'text-[#71717A] hover:bg-[#F5F5F7] hover:text-[#1C1C1E]'}`}
                ><Icon className="w-4 h-4" /></button>
              )
            })}
          </div>
          <div className="bg-white border border-[#EDEDEF] rounded-full p-1.5 flex flex-col gap-1.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
            <button type="button" onClick={() => logout()} className="w-8 h-8 rounded-full flex items-center justify-center text-[#71717A] hover:text-[#1C1C1E] cursor-pointer" title="Sign out"><LogOut className="w-4 h-4" /></button>
          </div>
        </aside>

        <main
          className={
            activeTab === 'Templates'
              ? 'flex-1 min-w-0 min-h-0 flex flex-col gap-5'
              : 'flex-1 min-w-0 min-h-0 overflow-y-auto pr-1 space-y-5'
          }
        >
          <div className="shrink-0 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-tight text-[#1C1C1E] leading-tight">{greeting()}, {firstName}</h1>
              <p className="text-sm text-[#71717A] mt-0.5">Monitor interest and bill-payment behaviour as % of users, and send targeted notifications.</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => logout()} className="lg:hidden px-4 py-2.5 rounded-full bg-white border border-[#EDEDEF] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"><LogOut className="w-3.5 h-3.5" />Sign out</button>
              {activeTab !== 'Overview' && (
                <button type="button" onClick={() => openSend(undefined, activeTab === 'Bills' ? 'bills' : activeTab === 'Mall Ads' ? 'ads' : 'any')} className="px-4 py-2.5 rounded-full bg-[#1C1C1E] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:bg-[#2C2C2E]">
                  <Send className="w-3.5 h-3.5" />{activeTab === 'Bills' ? 'New Bill Reminder' : activeTab === 'Mall Ads' ? 'New Mall Ad' : 'New Category Campaign'}
                </button>
              )}
            </div>
          </div>

          {activeTab === 'Overview' && (
            overview.loading && !o ? <Loading /> :
            overview.error && !o ? <ErrorBox message={overview.error} onRetry={overview.reload} /> :
            o && (
              <>
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                  <section className="xl:col-span-4 bg-white border border-[#EDEDEF] rounded-[24px] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-[#71717A]">Push-reachable Users</span>
                        <span className="px-2.5 py-1 rounded-full bg-[#F8F8FA] border border-[#EDEDEF] text-[11px] font-semibold text-[#1C1C1E] flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-[#10B981]" />Live
                        </span>
                      </div>
                      <div className="mt-2">
                        <div className="text-[34px] font-bold tracking-tight text-[#1C1C1E] leading-none">{o.pushReachPercent}%</div>
                        <div className="mt-2 flex items-center gap-1.5 text-xs">
                          <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#10B981] font-semibold">Push</span>
                          <span className="text-[#71717A]">of all users can receive a phone push</span>
                        </div>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-2.5">
                        <button type="button" onClick={() => openSend()} className="h-10 rounded-full bg-[#1C1C1E] hover:bg-[#2C2C2E] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"><ArrowUpRight className="w-3.5 h-3.5" />Send Push</button>
                        <button type="button" onClick={() => setActiveTab('Audience')} className="h-10 rounded-full bg-[#F8F8FA] hover:bg-[#EFEFF3] border border-[#EDEDEF] text-[#1C1C1E] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"><ArrowDownLeft className="w-3.5 h-3.5" />All Segments</button>
                      </div>
                    </div>
                    <div className="mt-5">
                      <div className="flex items-center justify-between text-xs mb-2.5">
                        <span className="font-semibold text-[#1C1C1E]">Top Categories <span className="text-[#71717A] font-normal">| {o.segments.length} tracked</span></span>
                      </div>
                      {topThree.length === 0 ? <Empty text="No category data yet." /> : (
                        <div className="grid grid-cols-3 gap-2.5">
                          {topThree.map((cat) => (
                            <button key={cat.id} type="button" onClick={() => openSend(cat.id)} className="text-left rounded-2xl bg-[#F8F8FA] hover:bg-[#F1F1F5] border border-[#EDEDEF] p-3 transition-colors cursor-pointer">
                              <div className="flex items-center justify-between mb-2">
                                <span className="px-1.5 py-0.5 rounded-md bg-white border border-[#E6E6EA] text-[10px] font-bold text-[#1C1C1E]">{cat.tag}</span>
                                <MoreVertical className="w-3 h-3 text-[#8E8E93]" />
                              </div>
                              <div className="text-sm font-bold text-[#1C1C1E]">{cat.percent}%</div>
                              <div className="text-[10px] text-[#71717A] truncate mt-0.5">{cat.reachPercent}% push-ready</div>
                              <div className={`text-[10px] font-semibold mt-1.5 ${cat.status === 'Active' ? 'text-[#10B981]' : 'text-[#EF4444]'}`}>{cat.shortName}</div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </section>

                  <section className="xl:col-span-4 bg-white border border-[#EDEDEF] rounded-[24px] p-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)] grid grid-cols-2 gap-3.5">
                    <div className="striped-coral rounded-[20px] p-4 text-white flex flex-col justify-between min-h-[144px]">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-white/90">Users Notified (30d)</span>
                        <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center"><Send className="w-3.5 h-3.5 text-white" /></div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold tracking-tight">{o.notifiedPercent30d}%</div>
                        <div className="mt-1.5 flex items-center gap-1.5 text-[11px]"><Badge v={o.notifiedChange} light /><span className="text-white/85">vs previous 30d</span></div>
                      </div>
                    </div>
                    {[
                      { label: 'Avg Open Rate', value: `${o.openRate}%`, icon: Bell, change: o.openRateChange, sub: 'vs previous 30d' },
                      { label: 'Category CTR', value: `${o.ctr}%`, icon: Sparkles, change: null, sub: 'read within 24h' },
                      { label: 'Push Reach', value: `${o.pushReachPercent}%`, icon: Users, change: null, sub: 'of all users' },
                    ].map((k) => {
                      const Icon = k.icon
                      return (
                        <div key={k.label} className="rounded-[20px] bg-[#F8F8FA] border border-[#EDEDEF] p-4 flex flex-col justify-between min-h-[144px]">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-[#71717A]">{k.label}</span>
                            <div className="w-7 h-7 rounded-full bg-white border border-[#E6E6EA] flex items-center justify-center text-[#1C1C1E]"><Icon className="w-3.5 h-3.5" /></div>
                          </div>
                          <div>
                            <div className="text-2xl font-bold tracking-tight text-[#1C1C1E]">{k.value}</div>
                            <div className="mt-1.5 flex items-center gap-1.5 text-[11px]"><Badge v={k.change} /><span className="text-[#71717A]">{k.sub}</span></div>
                          </div>
                        </div>
                      )
                    })}
                  </section>

                  <section className="xl:col-span-4 bg-white border border-[#EDEDEF] rounded-[24px] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] flex flex-col justify-between">
                    <div>
                      <h2 className="text-base font-semibold text-[#1C1C1E]">Category Interest</h2>
                      <p className="text-xs text-[#71717A] mt-0.5">User interest % &amp; push engagement by month</p>
                      <div className="mt-3 flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#1C1C1E]">Interest vs Push Reach</span>
                        <div className="flex items-center gap-3 text-[11px] text-[#71717A]">
                          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-xs bg-[#F25B34]" />Interest %</span>
                          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-xs bg-[#1C1C1E]" />Engaged %</span>
                        </div>
                      </div>
                    </div>
                    {o.monthly.length === 0 ? <Empty text="Not enough history yet." /> : (
                      <div className="mt-4 pt-2 flex items-end justify-between gap-2 h-[196px]">
                        {o.monthly.map((bar) => {
                          const topH = Math.max(6, Math.round(bar.interested * 1.1))
                          const botH = Math.max(6, Math.round(bar.engaged * 1.1))
                          return (
                            <div key={bar.label} className="flex-1 flex flex-col items-center gap-1.5 group">
                              <div className="text-[10px] font-semibold text-[#71717A] opacity-0 group-hover:opacity-100 transition-opacity">{bar.interested}%</div>
                              <div className="w-full max-w-[26px] flex flex-col items-center gap-1">
                                <div style={{ height: `${topH}px` }} className="w-full rounded-t-lg rounded-b-sm striped-coral transition-all group-hover:brightness-105" />
                                <div style={{ height: `${botH}px` }} className="w-full rounded-t-sm rounded-b-lg bg-[#1C1C1E] transition-all group-hover:bg-[#323236]" />
                              </div>
                              <span className="text-[10px] font-medium text-[#71717A]">{bar.label}</span>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </section>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                  <div className="xl:col-span-4 flex flex-col gap-5">
                    <section className="bg-white border border-[#EDEDEF] rounded-[24px] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                      <div className="flex items-center justify-between mb-3">
                        <h2 className="text-sm font-semibold text-[#1C1C1E]">Daily Reach Quota</h2>
                        <span className="text-[11px] font-semibold text-[#F25B34]">{quotaPercent}% used</span>
                      </div>
                      <div className="h-3.5 w-full rounded-full striped-track overflow-hidden">
                        <div style={{ width: `${quotaPercent}%` }} className="h-full rounded-full bg-[#F25B34] transition-all duration-300" />
                      </div>
                      <div className="mt-2.5 flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#1C1C1E]">{o.reachedTodayPercent}% <span className="font-normal text-[#71717A]">of users reached today</span></span>
                        <span className="font-semibold text-[#1C1C1E]">cap {o.dailyReachCapPercent}%</span>
                      </div>
                    </section>

                    <section className="bg-white border border-[#EDEDEF] rounded-[24px] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] flex-1">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-[#F8F8FA] border border-[#EDEDEF] flex items-center justify-center text-[#1C1C1E]"><Sparkles className="w-3.5 h-3.5" /></div>
                          <h2 className="text-sm font-semibold text-[#1C1C1E]">Latest Ad Cards</h2>
                        </div>
                        <button type="button" onClick={() => openSend()} className="px-3 py-1.5 rounded-full bg-[#F8F8FA] hover:bg-[#EFEFF3] border border-[#EDEDEF] text-xs font-semibold text-[#1C1C1E] flex items-center gap-1 cursor-pointer"><Plus className="w-3.5 h-3.5" />Add new</button>
                      </div>
                      {o.recentCampaigns.length === 0 ? <Empty text="No campaigns sent yet." /> : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {o.recentCampaigns.slice(0, 2).map((card, i) => (
                            <button key={card.id} type="button" onClick={() => openSend(card.segmentId)} className={`text-left rounded-[18px] p-4 min-h-[136px] flex flex-col justify-between transition-transform hover:-translate-y-0.5 cursor-pointer ${i % 2 === 0 ? 'bg-[#1C1C1E] text-white' : 'striped-coral text-white'}`}>
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                  <Wifi className="w-3.5 h-3.5 rotate-90 text-white/75" />
                                  <span className="px-2 py-0.5 rounded-full bg-white text-[#1C1C1E] text-[10px] font-bold">{card.status}</span>
                                </div>
                                <span className="text-[11px] font-bold text-white/90">{card.targetPercent}% of users</span>
                              </div>
                              <div>
                                <div className="text-xs font-bold leading-snug line-clamp-2">{card.title}</div>
                                <div className="text-[10px] text-white/75 mt-1 line-clamp-2">{card.body}</div>
                              </div>
                              <div className="flex items-center justify-between text-[10px] text-white/80 pt-1 border-t border-white/15">
                                <span>{card.segmentName}</span>
                                <span>{card.openRate !== null ? `Read ${card.openRate}%` : '—'}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </section>
                  </div>

                  <div className="xl:col-span-8">
                    <CampaignTable campaigns={o.recentCampaigns} onResend={openSend} />
                  </div>
                </div>
              </>
            )
          )}

          {activeTab === 'Campaigns' && <CampaignsTab onResend={openSend} notify={showToast} version={version} />}
          {activeTab === 'Bills' && <BillsTab bills={bills.data} loading={bills.loading} error={bills.error} reload={() => void bills.reload()} onSend={(id) => openSend(id, 'bills')} onResend={openSend} notify={showToast} version={version} />}
          {activeTab === 'Mall Ads' && <AdsTab onCustomize={(id) => openSend(id, 'ads')} onWinBack={(id) => openSend(`${id}:browsed`, 'ads')} onResend={(id) => openSend(id, 'ads')} notify={showToast} version={version} />}
          {activeTab === 'Audience' && <AudienceTab onSend={openSend} version={version} />}
          {activeTab === 'Templates' && <TemplatesTab notify={showToast} />}
          {activeTab === 'Analytics' && <AnalyticsTab version={version} />}
          {activeTab === 'Settings' && <SettingsTab notify={showToast} />}
        </main>
      </div>

      <SendNotificationModal
        open={modalOpen} audiences={audiences} scope={modalScope} initialAudienceId={modalSegmentId}
        onClose={() => setModalOpen(false)}
        onSent={(m) => { showToast(m); refresh() }}
      />
      
    </div>
  )
}
