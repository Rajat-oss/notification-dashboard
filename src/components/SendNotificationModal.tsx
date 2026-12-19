import React, { useEffect, useRef, useState } from 'react'
import { Bell, ImagePlus, Loader2, Send, Sparkles, Trash2, Users, X } from 'lucide-react'
import type { AudienceOption } from '../api/types'
import { API_BASE, notifApi, tokenStore } from '../api/client'
import { SCREENS } from '../lib/format'

export type ModalScope = 'any' | 'ads' | 'bills'

interface Props {
  open: boolean
  audiences: AudienceOption[]
  scope: ModalScope
  initialAudienceId?: string
  onClose: () => void
  onSent: (message: string) => void
}

const ALL = 'all'
const COPY: Record<ModalScope, { title: string; sub: string; label: string }> = {
  any: { title: 'Send Notification', sub: 'Pick an audience, customise the message and send or schedule it.', label: 'Target Audience' },
  ads: { title: 'Customize Mall Ad', sub: 'Send a custom Cikka Mall ad only to users interested in a category', label: 'Interested Category' },
  bills: { title: 'Send Bill Reminder', sub: 'Remind users whose credit-card bill is still unpaid', label: 'Unpaid Bill Audience' },
}
const BASIS: Record<AudienceOption['group'], string> = { all: 'all users', ads: 'active shoppers', bills: 'tracked users' }

type Who = 'all' | 'browsed' | 'buyers'
const WIN_BACK_TITLE = (cat: string) => `Still thinking about ${cat}?`
const WIN_BACK_BODY = 'Your picks are waiting — grab them before they sell out.'

export const SendNotificationModal: React.FC<Props> = ({ open, audiences, scope, initialAudienceId, onClose, onSent }) => {
  const options = audiences.filter((a) => scope === 'any' || a.group === scope)
  const [audienceId, setAudienceId] = useState(ALL)
  const [who, setWho] = useState<Who>('all')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [imagePreview, setImagePreview] = useState('')
  const [imageName, setImageName] = useState('')
  const [uploadingImage, setUploadingImage] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [screen, setScreen] = useState<string>('notifications')
  const [sendNow, setSendNow] = useState(true)
  const [when, setWhen] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const aud = options.find((a) => a.id === audienceId)

  const applyAudience = (id: string, mode: Who = 'all') => {
    setAudienceId(id)
    setWho(mode)
    const a = options.find((x) => x.id === id)
    if (a?.group === 'ads' && mode === 'browsed') { setTitle(WIN_BACK_TITLE(a.name)); setBody(WIN_BACK_BODY) }
    else { setTitle(a?.sampleTitle || ''); setBody(a?.sampleBody || '') }
  }
  const changeWho = (mode: Who) => {
    setWho(mode)
    if (aud?.group !== 'ads') return
    if (mode === 'browsed') { setTitle(WIN_BACK_TITLE(aud.name)); setBody(WIN_BACK_BODY) }
    else if (who === 'browsed') { setTitle(aud.sampleTitle); setBody(aud.sampleBody) }
  }

  useEffect(() => {
    if (!open) return
    const first = options[0]?.id
    // initialAudienceId may carry a "who" suffix for ads, e.g. "fashion:browsed"
    const [base, suffix] = (initialAudienceId || '').split(':')
    const exact = initialAudienceId && options.some((a) => a.id === initialAudienceId) ? initialAudienceId : undefined
    const mode: Who = !exact && (suffix === 'browsed' || suffix === 'buyers') ? suffix : 'all'
    const id = exact ?? (base && options.some((a) => a.id === base) ? base : scope === 'any' ? ALL : first || ALL)
    applyAudience(id, mode)
    setImageUrl('')
    setImagePreview('')
    setImageName('')
    setUploadingImage(false)
    setScreen(scope === 'bills' ? 'pay' : 'notifications')
    setSendNow(true)
    setWhen('')
    setErr(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialAudienceId, scope])

  if (!open) return null
  const copy = COPY[scope]
  const isAds = aud?.group === 'ads'
  const whoShare = who === 'browsed' ? aud?.browsedOnlyPercent ?? 0 : who === 'buyers' ? aud?.buyerPercent ?? 0 : 100
  const effective = aud?.percent != null ? Math.round(aud.percent * whoShare) / 100 : null
  const segmentId = isAds && who !== 'all' ? `${audienceId}:${who}` : audienceId
  const WHO_OPTIONS: { id: Who; label: string; pct: number }[] = [
    { id: 'all', label: 'Everyone interested', pct: 100 },
    { id: 'browsed', label: 'Browsed but never bought', pct: aud?.browsedOnlyPercent ?? 0 },
    { id: 'buyers', label: 'Bought', pct: aud?.buyerPercent ?? 0 },
  ]

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setErr('Please choose an image file (PNG, JPG, WebP).')
      return
    }
    setErr(null)
    const localPreview = URL.createObjectURL(file)
    setImagePreview(localPreview)
    setImageName(file.name)
    setUploadingImage(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const token = tokenStore.get()
      const apiOrigin = /^https?:\/\//i.test(API_BASE) ? new URL(API_BASE).origin : ''
      const res = await fetch(`${apiOrigin}/api/uploads/media?folder=notifications`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: form,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data?.url) {
        throw new Error(data?.error || `Upload failed (${res.status})`)
      }
      setImageUrl(String(data.url))
    } catch (e) {
      setErr((e as Error).message)
      setImagePreview('')
      setImageName('')
      setImageUrl('')
    } finally {
      setUploadingImage(false)
    }
  }

  const clearPhoto = () => {
    setImageUrl('')
    setImagePreview('')
    setImageName('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const submit = async () => {
    setErr(null)
    if (!title.trim() || !body.trim()) { setErr('Title and message are required.'); return }
    if (title.trim().length > 65) { setErr('Title can be at most 65 characters.'); return }
    if (uploadingImage) { setErr('Please wait for the photo upload to finish.'); return }
    if (imageUrl.trim() && !/^(https?:\/\/|\/)\S+$/i.test(imageUrl.trim())) { setErr('Invalid uploaded image URL.'); return }
    let scheduledFor: string | undefined
    if (!sendNow) {
      const d = new Date(when)
      if (!when || Number.isNaN(d.getTime()) || d.getTime() <= Date.now()) { setErr('Pick a future date and time to schedule.'); return }
      scheduledFor = d.toISOString()
    }
    setBusy(true)
    try {
      const { campaign } = await notifApi.createCampaign({
        segmentId, title: title.trim(), body: body.trim(), screen,
        imageUrl: imageUrl.trim() || undefined, reachPercent: 100, scheduledFor,
      })
      onSent(sendNow
        ? `Sending to “${campaign.segmentName}” now.`
        : `Campaign scheduled for “${campaign.segmentName}”.`)
      onClose()
    } catch (e) {
      setErr((e as Error).message)
    } finally { setBusy(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl rounded-3xl bg-white border border-[#EDEDEF] shadow-2xl overflow-hidden max-h-[95vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#F1F1F4]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#F25B34] flex items-center justify-center text-white"><Send className="w-4 h-4" /></div>
            <div>
              <h2 className="text-base font-bold text-[#1C1C1E]">{copy.title}</h2>
              <p className="text-xs text-[#71717A]">{copy.sub}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-full bg-[#F8F8FA] hover:bg-[#EFEFF3] flex items-center justify-center text-[#1C1C1E] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-5 gap-6">
          <div className="md:col-span-3 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C1C1E] mb-1.5">{copy.label}</label>
              <select value={audienceId} onChange={(e) => applyAudience(e.target.value)} className="w-full rounded-2xl bg-[#F8F8FA] border border-[#E6E6EA] px-3.5 py-2.5 text-sm font-medium text-[#1C1C1E] focus:outline-none focus:border-[#F25B34] cursor-pointer">
                {options.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.group === 'all' ? a.name : `${a.name} — ${a.percent ?? 0}%`}
                  </option>
                ))}
              </select>
            </div>
            {isAds && (
              <div>
                <label className="block text-xs font-semibold text-[#1C1C1E] mb-1.5">Who to target</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {WHO_OPTIONS.map((w) => (
                    <button key={w.id} type="button" disabled={w.id !== 'all' && w.pct <= 0} onClick={() => changeWho(w.id)}
                      className={`text-left rounded-2xl border px-3 py-2.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${who === w.id ? 'bg-[#1C1C1E] border-[#1C1C1E] text-white' : 'bg-[#F8F8FA] border-[#E6E6EA] text-[#1C1C1E] hover:bg-[#F1F1F4]'}`}>
                      <div className="text-[11px] font-semibold leading-snug">{w.label}</div>
                      <div className={`text-sm font-bold mt-0.5 ${who === w.id ? 'text-white' : 'text-[#F25B34]'}`}>{w.pct}%</div>
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#71717A] mt-1">Percentages are shares of everyone interested in {aud?.name}. “Browsed” = viewed or wishlisted in the last 30 days without buying.</p>
              </div>
            )}
            <div>
              <label className="flex items-center justify-between text-xs font-semibold text-[#1C1C1E] mb-1.5">
                <span>Notification Title</span><span className="font-normal text-[#71717A]">{title.length}/65</span>
              </label>
              <input type="text" value={title} maxLength={65} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Weekend Linen & Streetwear Drop" className="w-full rounded-2xl bg-[#F8F8FA] border border-[#E6E6EA] px-3.5 py-2.5 text-sm text-[#1C1C1E] focus:outline-none focus:border-[#F25B34]" />
            </div>
            <div>
              <label className="flex items-center justify-between text-xs font-semibold text-[#1C1C1E] mb-1.5">
                <span>Message Body</span><span className="font-normal text-[#71717A]">{body.length}/240</span>
              </label>
              <textarea rows={3} value={body} maxLength={240} onChange={(e) => setBody(e.target.value)} placeholder="Write the promotional or reminder message..." className="w-full rounded-2xl bg-[#F8F8FA] border border-[#E6E6EA] px-3.5 py-2.5 text-sm text-[#1C1C1E] focus:outline-none focus:border-[#F25B34] resize-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1C1E] mb-1.5">Photo <span className="font-normal text-[#71717A]">(optional)</span></label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
              />
              {imagePreview || imageUrl ? (
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#F8F8FA] border border-[#E6E6EA] p-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <img src={imagePreview || imageUrl} alt="Uploaded preview" className="w-11 h-11 rounded-xl object-cover shrink-0 border border-[#EDEDEF]" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1C1C1E] truncate">{imageName || 'Notification photo'}</p>
                      <p className="text-[11px] text-[#71717A]">{uploadingImage ? 'Uploading…' : 'Ready to attach'}</p>
                    </div>
                  </div>
                  <button type="button" onClick={clearPhoto} className="w-8 h-8 rounded-full bg-white border border-[#E6E6EA] hover:bg-red-50 hover:border-red-200 flex items-center justify-center text-[#71717A] hover:text-red-600 cursor-pointer shrink-0" title="Remove photo">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImage}
                  className="w-full rounded-2xl bg-[#F8F8FA] hover:bg-[#F1F1F4] border border-dashed border-[#D4D4D8] px-4 py-3 flex items-center justify-center gap-2 text-xs font-semibold text-[#1C1C1E] cursor-pointer transition-colors"
                >
                  {uploadingImage ? <Loader2 className="w-4 h-4 animate-spin text-[#F25B34]" /> : <ImagePlus className="w-4 h-4 text-[#F25B34]" />}
                  <span>{uploadingImage ? 'Uploading photo…' : 'Upload photo'}</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1C1C1E] mb-1.5">Deep Link Screen</label>
                <select value={screen} onChange={(e) => setScreen(e.target.value)} className="w-full rounded-2xl bg-[#F8F8FA] border border-[#E6E6EA] px-3 py-2 text-xs font-medium text-[#1C1C1E] focus:outline-none">
                  {SCREENS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1C1C1E] mb-1.5">Dispatch Mode</label>
                <div className="flex rounded-2xl bg-[#F8F8FA] p-1 border border-[#E6E6EA]">
                  <button type="button" onClick={() => setSendNow(true)} className={`flex-1 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${sendNow ? 'bg-[#1C1C1E] text-white' : 'text-[#71717A]'}`}>Send Now</button>
                  <button type="button" onClick={() => setSendNow(false)} className={`flex-1 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${!sendNow ? 'bg-[#1C1C1E] text-white' : 'text-[#71717A]'}`}>Schedule</button>
                </div>
              </div>
            </div>
            {!sendNow && (
              <div>
                <label className="block text-xs font-semibold text-[#1C1C1E] mb-1.5">Send at (your local time)</label>
                <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="w-full rounded-2xl bg-[#F8F8FA] border border-[#E6E6EA] px-3.5 py-2.5 text-sm text-[#1C1C1E] focus:outline-none focus:border-[#F25B34]" />
              </div>
            )}
          </div>

          <div className="md:col-span-2 flex flex-col justify-between gap-4">
            <div className="rounded-2xl bg-[#F8F8FA] border border-[#EDEDEF] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">Audience Match</span>
                {aud?.percent != null && <span className="px-2 py-0.5 rounded-full bg-[#F25B34]/10 text-[#F25B34] text-[11px] font-bold">{aud.percent}% of {BASIS[aud.group]}</span>}
              </div>
              <div className="flex items-baseline gap-2">
                <Users className="w-4 h-4 text-[#1C1C1E]" />
                <span className="text-2xl font-bold text-[#1C1C1E]">{aud?.reachPercent ?? '—'}{aud?.reachPercent != null && '%'}</span>
                <span className="text-xs text-[#71717A]">can get a phone push</span>
              </div>
              <p className="text-[11px] text-[#71717A] leading-relaxed">
                <span className="font-semibold text-[#1C1C1E]">{aud?.name ?? 'Audience'}{isAds && who !== 'all' ? (who === 'browsed' ? ' · browsed, not bought' : ' · bought') : ''}</span>
                {effective != null ? ` — this send covers about ${effective}% of ${BASIS[aud!.group]}.` : ' — everyone on Cikka.'} Users who turned off promotional offers in the app are skipped.
              </p>
            </div>
            <div className="rounded-2xl bg-[#1C1C1E] p-4 text-white space-y-2">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span className="flex items-center gap-1.5 font-medium text-white">
                  <span className="w-4 h-4 rounded-md bg-[#F25B34] flex items-center justify-center"><Bell className="w-2.5 h-2.5 text-white" /></span>
                  Cikka • Now
                </span>
                <Sparkles className="w-3.5 h-3.5 text-[#F25B34]" />
              </div>
              <p className="text-xs font-bold leading-snug">{title || 'Notification Title'}</p>
              <p className="text-[11px] text-zinc-300 leading-relaxed line-clamp-3">{body || 'Your message will appear here.'}</p>
              {(imagePreview || imageUrl.trim()) && <img src={imagePreview || imageUrl.trim()} alt="" className="rounded-xl w-full max-h-28 object-cover" onError={(e) => { (e.currentTarget.style.display = 'none') }} />}
            </div>
          </div>
        </div>

        {err && <div className="mx-6 mb-4 rounded-2xl bg-red-50 text-red-700 text-xs px-4 py-2.5" role="alert">{err}</div>}

        <div className="flex items-center justify-end gap-2.5 px-6 py-4 bg-[#F8F8FA] border-t border-[#EDEDEF]">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-full bg-white border border-[#E6E6EA] text-xs font-semibold text-[#1C1C1E] hover:bg-[#F1F1F4] cursor-pointer">Cancel</button>
          <button type="button" disabled={busy} onClick={submit} className="px-5 py-2 rounded-full bg-[#1C1C1E] hover:bg-[#2C2C2E] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            {sendNow
              ? (aud?.percent != null ? `Send (${effective ?? aud.percent}% of ${BASIS[aud.group]})` : 'Send Notification')
              : 'Schedule Campaign'}
          </button>
        </div>
      </div>
    </div>
  )
}
