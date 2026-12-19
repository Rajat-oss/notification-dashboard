import { Loader2, RefreshCw } from 'lucide-react'

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#71717A]">
      <Loader2 className="w-4 h-4 animate-spin" /> {label}
    </div>
  )
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-2xl bg-red-50 border border-red-100 text-red-700 text-xs px-4 py-3 flex items-center justify-between gap-3">
      <span>{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="px-3 py-1 rounded-full bg-white border border-red-100 font-semibold flex items-center gap-1 cursor-pointer">
          <RefreshCw className="w-3 h-3" /> Retry
        </button>
      )}
    </div>
  )
}

export function Empty({ text }: { text: string }) {
  return <div className="py-10 text-center text-xs text-[#71717A]">{text}</div>
}
