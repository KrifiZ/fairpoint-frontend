import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../shared/utils/api/client'
import type { Me } from '../shared/types/api'
import { meKey, useMe } from '../features/auth/useMe'
import { FormError, Input } from '../features/auth/components'
import { cn } from '../shared/lib/utils'

const RESEND_SECONDS = 45

/** One real input (paste and SMS autofill work) drawn as six boxes. */
function CodeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="group relative flex w-full max-w-100 gap-2.5">
      <span className="sr-only">6-digit code</span>
      {Array.from({ length: 6 }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={cn(
            'flex h-17.5 flex-1 items-center justify-center rounded-xl border-2 bg-white font-display text-[32px]',
            value[i] ? 'border-brand bg-[#F7F4FF]' : 'border-line',
            i === Math.min(value.length, 5) && 'group-focus-within:border-brand group-focus-within:ring-3 group-focus-within:ring-haze',
          )}
        >
          {value[i]}
        </span>
      ))}
      <input
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        className="absolute inset-0 cursor-text opacity-0"
      />
    </label>
  )
}

function Verified({ me }: { me: Me }) {
  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <h1 className="m-0 font-display text-[clamp(44px,6vw,64px)] leading-[0.98]">
          You're <span className="hl">in</span>, {me.displayName}.
        </h1>
        <div aria-hidden="true" className="relative size-30 flex-none rotate-10">
          <svg width="120" height="120" viewBox="-2 -2 104 104" className="absolute inset-0">
            <polygon
              points="50.0,0.0 58.7,12.0 71.7,5.0 74.3,19.5 89.1,18.8 85.1,33.1 98.7,38.9 89.0,50.0 98.7,61.1 85.1,66.9 89.1,81.2 74.3,80.5 71.7,95.0 58.7,88.0 50.0,100.0 41.3,88.0 28.3,95.0 25.7,80.5 10.9,81.2 14.9,66.9 1.3,61.1 11.0,50.0 1.3,38.9 14.9,33.1 10.9,18.8 25.7,19.5 28.3,5.0 41.3,12.0"
              fill="#C8FFE9"
              stroke="#1B1440"
              strokeWidth="2"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 text-center">
            <span className="text-[10px] font-semibold tracking-[0.08em]">EMAIL</span>
            <span className="font-display text-xl leading-none">OK</span>
          </div>
        </div>
      </div>
      <p className="m-0 text-[17px] leading-relaxed text-muted">Your email is verified. You have 3 free arguments this month.</p>
      <div className="flex flex-wrap gap-2.5">
        <Link to="/new" className="btn btn-go">Start an argument</Link>
        <Link to="/court" className="btn btn-ghost">Browse the court</Link>
      </div>
    </>
  )
}

export default function VerifyPage() {
  const qc = useQueryClient()
  const me = useMe().data
  const [code, setCode] = useState('')
  const [left, setLeft] = useState(RESEND_SECONDS)
  const [newEmail, setNewEmail] = useState<string | null>(null)

  useEffect(() => {
    if (left <= 0) return
    const t = setTimeout(() => setLeft(left - 1), 1000)
    return () => clearTimeout(t)
  }, [left])

  const onMe = (next: Me) => qc.setQueryData(meKey, next)

  const verify = useMutation({
    mutationFn: () => api<Me>('/auth/verify-email', { method: 'POST', json: { code } }),
    onSuccess: onMe,
    onError: () => setCode(''),
  })
  const resend = useMutation({
    mutationFn: () => api('/auth/verify-email/resend', { method: 'POST' }),
    onSuccess: () => setLeft(RESEND_SECONDS),
  })
  const changeEmail = useMutation({
    mutationFn: (email: string) => api<Me>('/auth/email', { method: 'PUT', json: { email } }),
    onSuccess: (next) => {
      onMe(next)
      setNewEmail(null)
      setCode('')
      setLeft(RESEND_SECONDS)
    },
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (code.length === 6) verify.mutate()
  }

  const error = verify.error ?? resend.error ?? changeEmail.error

  // RequireAuth only lets users in, but on logout this renders once more before the redirect.
  if (!me) return null

  return (
    <main className="mx-auto flex max-w-300 justify-center px-4 pt-14 pb-24 sm:px-6">
      <div className="card flex w-full max-w-160 flex-col gap-5.5 p-6 sm:p-10">
        {me.emailVerifiedAt ? (
          <Verified me={me} />
        ) : (
          <>
            <span className="self-start rounded-lg bg-ink px-3 py-1.5 text-[13px] font-semibold tracking-[0.08em] text-white">STEP 2 OF 2</span>
            <h1 className="m-0 font-display text-[clamp(44px,6vw,64px)] leading-[0.98]">
              Check your <span className="hl">inbox</span>.
            </h1>
            <p className="m-0 text-[17px] leading-relaxed text-muted">
              We sent a 6-digit code to <b>{me.email}</b>. Type it here, or tap the button in the email.
            </p>

            {newEmail === null ? (
              <form onSubmit={submit} className="flex flex-col gap-5.5">
                <CodeInput value={code} onChange={setCode} />
                <FormError message={error?.message} />
                <button type="submit" disabled={code.length < 6 || verify.isPending} className="btn btn-go min-h-14.5 w-full text-[19px]">
                  {verify.isPending ? 'Checking…' : 'Verify email'}
                </button>
              </form>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  changeEmail.mutate(newEmail)
                }}
                className="flex flex-col gap-3"
              >
                <label className="flex flex-col gap-2 text-sm font-semibold text-muted">
                  New email
                  <Input type="email" required autoFocus autoComplete="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
                </label>
                <FormError message={changeEmail.error?.message} />
                <div className="flex flex-wrap gap-2.5">
                  <button type="submit" disabled={changeEmail.isPending} className="btn btn-go">Send a new code</button>
                  <button type="button" onClick={() => setNewEmail(null)} className="btn btn-ghost">Cancel</button>
                </div>
              </form>
            )}

            <div className="flex flex-wrap justify-between gap-2.5 border-t-2 border-dashed border-dash pt-4 text-[15px] font-semibold">
              {left > 0 ? (
                <span className="text-subtle" aria-live="polite">
                  Resend code in 0:{String(left).padStart(2, '0')}
                </span>
              ) : (
                <button type="button" onClick={() => resend.mutate()} disabled={resend.isPending} className="cursor-pointer text-brand">
                  Resend code
                </button>
              )}
              {newEmail === null && (
                <button type="button" onClick={() => setNewEmail(me.email)} className="cursor-pointer text-brand">
                  Wrong email? Change it
                </button>
              )}
            </div>
            <span className="text-[13px] text-subtle">Can't find it? Check spam. The code works for 15 minutes.</span>
          </>
        )}
      </div>
    </main>
  )
}
