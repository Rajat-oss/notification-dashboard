export type Category = 'orders' | 'bills' | 'rewards' | 'deals' | 'system'
export const CATEGORIES: Category[] = ['orders', 'bills', 'rewards', 'deals', 'system']

export interface AdminUser { id: string; email: string; name: string; role: string }

export interface Segment {
  id: string; name: string; shortName: string; tag: string
  /** % of active shoppers (browsed, wishlisted or bought in the last 30 days) interested in this category */
  percent: number
  /** % of that audience that can receive a phone push */
  reachPercent: number
  /** % of the interested audience that bought in this category */
  buyerPercent: number
  /** % of the interested audience that browsed / wishlisted but never bought */
  browsedOnlyPercent: number
  growth: number
  status: 'Active' | 'Paused'; avgCtr: number; sampleAdTitle: string; sampleAdBody: string
}

export type CampaignStatus = 'Sent' | 'Scheduled' | 'Failed' | 'Sending' | 'Cancelled'
export interface Campaign {
  id: string; code: string; segmentId: string; segmentName: string
  title: string; body: string; screen: string | null; imageUrl: string | null; status: CampaignStatus
  /** % of the chosen audience targeted */
  reachPercent: number
  /** % of ALL users targeted */
  targetPercent: number
  deliveredPercent: number | null
  error: string | null
  openRate: number | null; scheduledFor: string | null; sentAt: string | null
  createdAt: string; createdBy: string | null
}

export interface Overview {
  pushReachPercent: number
  notifiedPercent30d: number; notifiedChange: number | null
  openRate: number; openRateChange: number | null; ctr: number
  reachedTodayPercent: number; dailyReachCapPercent: number; quotaUsedPercent: number
  segments: Segment[]
  monthly: { label: string; interested: number; engaged: number }[]
  recentCampaigns: Campaign[]
}

export interface BillBucket { id: string; label: string; percent: number; reachPercent: number; hasAudience: boolean }
export interface BillsOverview {
  windowDays: number
  trackedPercentOfUsers: number
  paidPercent: number; unpaidPercent: number; unpaidReachPercent: number
  buckets: BillBucket[]
  sampleTitle: string; sampleBody: string
}

/** One selectable audience in the send modal. */
export interface AudienceOption {
  id: string; name: string; group: 'all' | 'ads' | 'bills'
  percent: number | null; reachPercent: number | null
  /** ads only: split of the interested audience */
  buyerPercent?: number; browsedOnlyPercent?: number
  sampleTitle: string; sampleBody: string; hasAudience: boolean
}

export interface Template {
  key: string; name: string; description: string; category: Category
  title: string; body: string; defaultTitle: string; defaultBody: string
  variables: { name: string; sample: string }[]
  screen: string | null; actionLabel: string | null
  enabled: boolean; isCustomised: boolean; updatedAt: string | null; updatedBy: string | null
}

export interface Settings {
  pushEnabled: boolean; dailyReachCapPercent: number; perUserDailyPromoCap: number
  quietHours: { enabled: boolean; start: string; end: string }
  categories: Record<Category, boolean>
  updatedAt: string | null; updatedBy: string | null
}

export interface Analytics {
  byCategory: { category: string; sharePercent: number; readRate: number }[]
  byTemplate: { key: string; name: string; sharePercent: number; readRate: number }[]
  daily: { date: string; reachedPercent: number; readRate: number }[]
}
