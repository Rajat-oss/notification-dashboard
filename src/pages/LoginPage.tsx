import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, Info, Loader2 } from 'lucide-react'
import { Ticket } from './Ticket'
import { useAuth } from '../auth/AuthContext'
import { ApiError } from '../api/client'

export function LoginPage() {
  const { login, reason } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [fieldErr, setFieldErr] = useState<{ email?: string; password?: string }>({})
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setErr(null)
    const fe: { email?: string; password?: string } = {}
    const em = email.trim()
    if (!em) fe.email = 'Email is required'
    else if (!/^\S+@\S+\.\S+$/.test(em)) fe.email = 'Enter a valid email'
    if (!password) fe.password = 'Password is required'
    setFieldErr(fe)
    if (fe.email || fe.password) return
    setBusy(true)
    try {
      await login(em, password)
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : 'Something went wrong. Please try again.')
      setPassword('')
    } finally { setBusy(false) }
  }

  return (
    <div className="min-h-screen bg-app grid place-items-center p-6">
      <div className="w-full max-w-[1040px] min-h-[640px] bg-white rounded-[28px] border border-line shadow-[0_40px_80px_-40px_rgba(24,24,27,.25)] grid grid-cols-1 md:grid-cols-2 overflow-hidden">
        <div className="relative hidden md:flex bg-gradient-to-b from-zinc-50 to-white items-start justify-center border-r border-line/60 overflow-hidden">
          <div className="absolute inset-0 opacity-50 [background-image:radial-gradient(#E4E4E7_1px,transparent_1px)] [background-size:18px_18px]" />
          <div className="relative -mt-2"><Ticket /></div>
        </div>

        <div className="flex flex-col justify-center px-8 sm:px-14 py-12">
          <div className="max-w-[360px] w-full mx-auto text-center">
            <img src="/logo.png" alt="Cikka" draggable={false} className="h-14 w-14 mx-auto object-contain drop-shadow-[0_6px_14px_rgba(124,58,237,.25)]" />
            <h1 className="mt-4 text-[22px] font-semibold tracking-[-0.02em] text-brand">Sign in to Cikka Notify</h1>
            <p className="text-ink-soft mt-1 text-[13.5px]">Internal portal for push &amp; notification management.</p>
            <div className="h-px bg-line my-7" />

            {reason && !err && <div className="mb-4 rounded-xl bg-amber-50 text-amber-800 text-[12.5px] px-3 py-2.5 text-left" role="status">{reason}</div>}
            {err && <div className="mb-4 rounded-xl bg-red-50 text-red-700 text-[12.5px] px-3 py-2.5 text-left animate-fade-in" role="alert">{err}</div>}

            <form onSubmit={submit} className="text-left space-y-4" noValidate>
              <div>
                <label className="label" htmlFor="email">Work email</label>
                <input id="email" className="input h-11" type="email" autoComplete="username" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@cikka.club" aria-invalid={!!fieldErr.email} />
                {fieldErr.email && <p className="text-red-600 text-[12px] mt-1">{fieldErr.email}</p>}
              </div>
              <div>
                <label className="label" htmlFor="password">Password</label>
                <div className="relative">
                  <input id="password" className="input h-11 pr-10" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!fieldErr.password} />
                  <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-ink-muted hover:text-ink cursor-pointer" aria-label={show ? 'Hide password' : 'Show password'}>
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErr.password && <p className="text-red-600 text-[12px] mt-1">{fieldErr.password}</p>}
              </div>
              <button type="submit" disabled={busy} className="btn-dark w-full h-12 rounded-full text-[14px] mt-2">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Continue'}
              </button>
            </form>

            <p className="mt-6 text-[12px] text-ink-muted flex items-center justify-center gap-1.5"><Info className="h-3.5 w-3.5" />Access is logged and monitored.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
