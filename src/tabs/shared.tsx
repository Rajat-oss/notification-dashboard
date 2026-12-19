import type { ReactNode } from 'react'

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <section className={`bg-white border border-[#EDEDEF] rounded-[24px] p-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)] ${className}`}>{children}</section>
)

export const Toggle = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) => (
  <button
    type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
    className={`relative w-10 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${on ? 'bg-[#1C1C1E]' : 'bg-[#D4D4D8]'}`}
  >
    <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-4' : ''}`} />
  </button>
)

export const fieldCls = 'w-full rounded-2xl bg-[#F8F8FA] border border-[#E6E6EA] px-3.5 py-2.5 text-sm text-[#1C1C1E] focus:outline-none focus:border-[#F25B34]'
export const labelCls = 'block text-xs font-semibold text-[#1C1C1E] mb-1.5'
export const darkBtn = 'px-4 py-2 rounded-full bg-[#1C1C1E] hover:bg-[#2C2C2E] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer'
export const softBtn = 'px-4 py-2 rounded-full bg-[#F8F8FA] hover:bg-[#EFEFF3] border border-[#EDEDEF] text-xs font-semibold text-[#1C1C1E] flex items-center gap-1.5 cursor-pointer disabled:opacity-60'
