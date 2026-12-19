import { notifApi } from '../api/client'
import { CampaignTable } from '../components/CampaignTable'
import { ErrorBox, Loading } from '../components/States'
import { useLoad } from '../lib/useLoad'

export function CampaignsTab({ onResend, notify, version }: { onResend: (segmentId: string) => void; notify: (m: string) => void; version: number }) {
  const { data, error, loading, reload } = useLoad(() => notifApi.campaigns({ limit: 200 }), [version])

  const cancel = async (id: string) => {
    if (!window.confirm('Cancel this scheduled campaign?')) return
    try { await notifApi.cancelCampaign(id); notify('Scheduled campaign cancelled.'); void reload() }
    catch (e) { notify((e as Error).message) }
  }

  if (loading && !data) return <Loading />
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />
  return (
    <CampaignTable
      title="All Campaigns" allStatuses campaigns={data?.campaigns ?? []}
      onResend={onResend} onCancel={(c) => void cancel(c.id)}
    />
  )
}
