import { Loader2, RotateCcw, Save } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { notifApi } from '../api/client'
import { CATEGORIES, type Template } from '../api/types'
import { Empty, ErrorBox, Loading } from '../components/States'
import { SCREENS, fmtDate } from '../lib/format'
import { useLoad } from '../lib/useLoad'
import { Card, Toggle, darkBtn, fieldCls, labelCls, softBtn } from './shared'

export function TemplatesTab({ notify }: { notify: (m: string) => void }) {
  const { data, error, loading, reload, setData } = useLoad(() => notifApi.templates())
  const [selKey, setSelKey] = useState<string | null>(null)
  const templates = data?.templates ?? []
  const selected = templates.find((t) => t.key === selKey) ?? templates[0] ?? null

  const grouped = useMemo(() => CATEGORIES.map((c) => ({ c, items: templates.filter((t) => t.category === c) })).filter((g) => g.items.length), [templates])

  const replace = (t: Template) => setData((d) => (d ? { templates: d.templates.map((x) => (x.key === t.key ? t : x)) } : d))

  if (loading && !data) return <Loading />
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />
  if (!selected) return <Card><Empty text="No templates found." /></Card>

  return (
    <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-12 gap-5">
      <Card className="xl:col-span-4 !p-4 space-y-4 h-full min-h-0 overflow-y-auto">
        {grouped.map((g) => (
          <div key={g.c}>
            <div className="px-2 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">{g.c}</div>
            <div className="space-y-1">
              {g.items.map((t) => (
                <button
                  key={t.key} type="button" onClick={() => setSelKey(t.key)}
                  className={`w-full text-left rounded-2xl px-3 py-2.5 border transition-colors cursor-pointer ${selected.key === t.key ? 'bg-[#1C1C1E] border-[#1C1C1E] text-white' : 'bg-[#F8F8FA] border-[#EDEDEF] hover:bg-[#F1F1F5] text-[#1C1C1E]'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate">{t.name}</span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {t.isCustomised && <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${selected.key === t.key ? 'bg-white/20' : 'bg-[#F25B34]/10 text-[#F25B34]'}`}>EDITED</span>}
                      <span className={`w-1.5 h-1.5 rounded-full ${t.enabled ? 'bg-[#10B981]' : 'bg-[#EF4444]'}`} />
                    </span>
                  </div>
                  <div className={`text-[11px] mt-0.5 truncate ${selected.key === t.key ? 'text-white/70' : 'text-[#71717A]'}`}>{t.title}</div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </Card>
      <Editor key={selected.key} t={selected} onSaved={replace} notify={notify} />
    </div>
  )
}

function Editor({ t, onSaved, notify }: { t: Template; onSaved: (t: Template) => void; notify: (m: string) => void }) {
  const [title, setTitle] = useState(t.title)
  const [body, setBody] = useState(t.body)
  const [screen, setScreen] = useState(t.screen ?? '')
  const [actionLabel, setActionLabel] = useState(t.actionLabel ?? '')
  const [enabled, setEnabled] = useState(t.enabled)
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState<{ title: string; body: string; unresolved: string[] } | null>(null)
  const focus = useRef<'title' | 'body'>('body')
  const titleRef = useRef<HTMLInputElement>(null)
  const bodyRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    setTitle(t.title); setBody(t.body); setScreen(t.screen ?? ''); setActionLabel(t.actionLabel ?? ''); setEnabled(t.enabled)
  }, [t])

  useEffect(() => {
    let alive = true
    const id = setTimeout(() => {
      notifApi.previewTemplate(t.key, { title, body }).then((p) => { if (alive) setPreview(p) }).catch(() => { if (alive) setPreview(null) })
    }, 300)
    return () => { alive = false; clearTimeout(id) }
  }, [t.key, title, body])

  const dirty = title !== t.title || body !== t.body || (screen || null) !== t.screen || (actionLabel || null) !== t.actionLabel || enabled !== t.enabled

  const insert = (name: string) => {
    const token = `{{${name}}}`
    const isTitle = focus.current === 'title'
    const el = isTitle ? titleRef.current : bodyRef.current
    const cur = isTitle ? title : body
    const set = isTitle ? setTitle : setBody
    const s = el?.selectionStart ?? cur.length, e = el?.selectionEnd ?? cur.length
    set(cur.slice(0, s) + token + cur.slice(e))
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(s + token.length, s + token.length) })
  }

  const save = async () => {
    if (!title.trim() || !body.trim()) { notify('Title and body cannot be empty.'); return }
    setBusy(true)
    try {
      const { template } = await notifApi.updateTemplate(t.key, { title: title.trim(), body: body.trim(), screen: screen || null, actionLabel: actionLabel.trim() || null, enabled })
      onSaved(template)
      notify(`Template “${template.name}” saved.`)
    } catch (e) { notify((e as Error).message) } finally { setBusy(false) }
  }
  const reset = async () => {
    if (!window.confirm('Reset this template to its built-in default?')) return
    setBusy(true)
    try {
      const { template } = await notifApi.resetTemplate(t.key)
      onSaved(template)
      notify('Template reset to default.')
    } catch (e) { notify((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <Card className="xl:col-span-8 space-y-5 h-full min-h-0 overflow-y-auto">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-[#1C1C1E]">{t.name}</h2>
            <span className="px-2 py-0.5 rounded-md bg-[#F8F8FA] border border-[#E6E6EA] text-[10px] font-bold text-[#1C1C1E]">{t.key}</span>
          </div>
          <p className="text-xs text-[#71717A] mt-0.5">{t.description}</p>
          {t.updatedAt && <p className="text-[11px] text-[#A1A1AA] mt-1">Last edited {fmtDate(t.updatedAt)}{t.updatedBy ? ` by ${t.updatedBy}` : ''}</p>}
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold text-[#1C1C1E]">
          {enabled ? 'Enabled' : 'Disabled'}
          <Toggle on={enabled} onChange={setEnabled} label="Enabled" />
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 space-y-4">
          <div>
            <label className={labelCls}>Title</label>
            <input ref={titleRef} value={title} onFocus={() => (focus.current = 'title')} onChange={(e) => setTitle(e.target.value)} className={fieldCls} />
          </div>
          <div>
            <label className={labelCls}>Message body</label>
            <textarea ref={bodyRef} rows={4} value={body} onFocus={() => (focus.current = 'body')} onChange={(e) => setBody(e.target.value)} className={`${fieldCls} resize-none`} />
          </div>
          {t.variables.length > 0 && (
            <div>
              <div className={labelCls}>Variables <span className="font-normal text-[#71717A]">— click to insert</span></div>
              <div className="flex flex-wrap gap-1.5">
                {t.variables.map((v) => (
                  <button key={v.name} type="button" onClick={() => insert(v.name)} title={`Sample: ${v.sample}`} className="px-2.5 py-1 rounded-full bg-[#F8F8FA] border border-[#E6E6EA] hover:bg-[#EFEFF3] text-[11px] font-mono text-[#1C1C1E] cursor-pointer">
                    {`{{${v.name}}}`}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Opens screen</label>
              <select value={screen} onChange={(e) => setScreen(e.target.value)} className={fieldCls}>
                <option value="">None (notifications list)</option>
                {SCREENS.map((s) => <option key={s} value={s}>{s}</option>)}
                {screen && !(SCREENS as readonly string[]).includes(screen) && <option value={screen}>{screen}</option>}
              </select>
            </div>
            <div>
              <label className={labelCls}>Action button label</label>
              <input value={actionLabel} onChange={(e) => setActionLabel(e.target.value)} placeholder="e.g. View Order" className={fieldCls} />
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">Live preview</div>
          <div className="rounded-2xl bg-[#1C1C1E] p-4 text-white space-y-2">
            <div className="text-[11px] text-zinc-400 font-medium text-white">Cikka • Now</div>
            <p className="text-xs font-bold leading-snug">{preview?.title ?? title}</p>
            <p className="text-[11px] text-zinc-300 leading-relaxed">{preview?.body ?? body}</p>
          </div>
          {preview && preview.unresolved.length > 0 && (
            <div className="rounded-2xl bg-amber-50 text-amber-800 text-[11px] px-3 py-2">
              Unknown variable{preview.unresolved.length > 1 ? 's' : ''}: {preview.unresolved.map((u) => `{{${u}}}`).join(', ')}. If a variable can’t be filled at send time, the built-in message is sent instead.
            </div>
          )}
          <p className="text-[11px] text-[#71717A]">Preview uses sample values. Default: <span className="font-semibold text-[#1C1C1E]">{t.defaultTitle}</span></p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#F1F1F4]">
        <button type="button" disabled={busy || !t.isCustomised} onClick={reset} className={softBtn}><RotateCcw className="w-3.5 h-3.5" />Reset to default</button>
        <button type="button" disabled={busy || !dirty} onClick={save} className={darkBtn}>
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}Save template
        </button>
      </div>
    </Card>
  )
}
