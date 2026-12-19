# Cikka Notification Admin API (contract)

Base: `/api/admin` on cikka-backend (dev proxy: `http://localhost:4000`). All JSON.
Auth: `POST /auth/login` returns `{ token, user }`. Send `Authorization: Bearer <token>` on everything else.
Errors: `{ error: string }` with 4xx/5xx. 401 => token invalid/expired => dashboard must sign out.
Allowed roles for `/notifications/*`: SUPER_ADMIN, NOTIFICATION_ADMIN.

## Auth
- `POST /auth/login` `{ email, password }` -> `{ token, user: { id, email, name, role } }`
- `GET /auth/me` -> `{ admin: { id, email, name, role, isActive } }`

## Notifications (`/notifications`)

### PERCENTAGES ONLY
The dashboard never shows user counts or notification counts. Every figure is a percentage (of all users, of an audience, or of a rate). Backend responses no longer contain counts.

### GET /notifications/overview
```
{
  pushReachPercent: number,        // % of all users that can receive a phone push
  notifiedPercent30d: number, notifiedChange: number | null,    // % of all users notified in 30d (+ change in percentage points vs prior 30d)
  openRate: number, openRateChange: number | null,              // % of notifications opened (+ pp change)
  ctr: number,                     // % opened within 24h
  reachedTodayPercent: number,     // % of all users reached by admin campaigns today
  dailyReachCapPercent: number,    // setting
  quotaUsedPercent: number,        // reachedToday / cap * 100
  segments: Segment[],
  monthly: { label, interested, engaged }[],    // interested = % of users notified that month, engaged = % of those who opened
  recentCampaigns: Campaign[]
}
```

### GET /notifications/audience  (Mall category interest)
`{ segments: Segment[] }`
```
Segment = { id, name, shortName, tag,
  percent,             // % of all ACTIVE shoppers (browsed, wishlisted or bought in last 30d) interested in this category
  reachPercent,        // % of this audience that can receive a phone push
  buyerPercent,        // % of the interested who BOUGHT in this category (30d)
  browsedOnlyPercent,  // % of the interested who browsed/wishlisted but did NOT buy (30d)
  growth,              // % change in interested shoppers vs previous 30d
  status: 'Active'|'Paused', avgCtr: number, sampleAdTitle, sampleAdBody }
```
Interest signals come from the app: product viewed, category opened, wishlist add (POST /api/user/interest-events) plus purchases.
Targetable segment ids: `<id>` (everyone interested), `<id>:browsed` (browsed, never bought), `<id>:buyers` (bought). e.g. `fashion:browsed`. `all` = everyone.

### GET /notifications/bills  (unpaid bills)
```
{ windowDays: 30,
  trackedPercentOfUsers: number,   // % of ALL users with a tracked card bill (card_bill_cache) due within last 30 / next 45 days
  paidPercent: number, unpaidPercent: number,   // of tracked users, since their latest reminder
  unpaidReachPercent: number,      // % of unpaid users that can receive a phone push
  buckets: { id, label, percent, reachPercent, hasAudience }[],  // percent = % of tracked users; ids: bills:unpaid, bills:overdue, bills:due-0-3, bills:due-4-7, bills:due-8plus
  sampleTitle, sampleBody }
```
Campaign `segmentId` may be one of the bucket ids.

### Templates
(unchanged)

### Settings
```
Settings = { pushEnabled, dailyReachCapPercent (1-100, max % of all users campaigns may reach per day),
  perUserDailyPromoCap (promos one user may get per day), quietHours: {enabled,start,end},
  categories: {orders,bills,rewards,deals,system}, updatedAt, updatedBy }
```

### Campaigns
```
Campaign = { id, code, segmentId, segmentName, title, body, screen, imageUrl: string|null,
  status: 'Sent'|'Scheduled'|'Failed'|'Sending'|'Cancelled',
  reachPercent,       // % of the chosen audience targeted (random sample)
  targetPercent,      // % of ALL users targeted
  deliveredPercent: number|null,   // % of targeted users it reached
  openRate: number|null, scheduledFor, sentAt, createdAt, createdBy }
```
- `GET /notifications/campaigns?status=&q=&limit=&kind=` (`kind` = `bills` | `ads`) -> `{ campaigns }`
- `POST /notifications/campaigns` `{ segmentId, title, body, screen?, imageUrl? (https), reachPercent? (1-100, default 100), scheduledFor? }` -> `{ campaign }` (201). 400/409 errors carry `{ error }`.
- `POST /notifications/campaigns/:id/cancel`

### Analytics
`GET /notifications/analytics?days=30` ->
```
{ byCategory: { category, sharePercent, readRate }[],
  byTemplate: { key, name, sharePercent, readRate }[],
  daily: { date, reachedPercent, readRate }[] }
```
