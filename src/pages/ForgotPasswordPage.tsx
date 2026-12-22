import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useMutation } from '@tanstack/react-query'
import { api } from '../shared/utils/api/client'
import { AuthLayout, Field, FormError, Input } from '../features/auth/components'

/** The answer is the same whether or not the email has an account, so the page can't be used to find accounts. */
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [wait, setWait] = useState(0)
  const send = useMutation({
    mutationFn: (to: string) => api('/auth/forgot-password', { method: 'POST', json: { email: to } }),
    onSuccess: (_, to) => {
      setSentTo(to)
      setWait(60)
    },
  })
  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())

  if (sentTo)
    return (
      <AuthLayout>
        <span className="text-xs font-semibold tracking-[0.08em] text-subtle">LINK SENT</span>
        <h1 className="m-0 font-display text-[clamp(44px,5.6vw,64px)] leading-[0.98]">Check your <span className="hl">inbox</span>.</h1>
        <p className="m-0 leading-relaxed text-muted">
          If <b className="text-ink">{sentTo}</b> has a FairPoint account, a reset link is on its way. It works for 30 minutes.
        </p>
        <button type="button" className="btn btn-ghost" disabled={wait > 0 || send.isPending} onClick={() => send.mutate(sentTo)}>
          {wait > 0 ? `Resend in 0:${String(wait).padStart(2, '0')}` : 'Resend the link'}
        </button>
        <button type="button" className="self-start text-sm font-semibold text-brand underline" onClick={() => setSentTo(null)}>Use a different email</button>
        <p className="m-0 text-sm text-subtle">Nothing after a few minutes? Check spam, or make sure it's the email you signed up with.</p>
      </AuthLayout>
    )

  return (
    <AuthLayout>
      <Link to="/login" className="self-start text-[15px] font-semibold text-brand">← Back to log in</Link>
      <h1 className="m-0 font-display text-[clamp(44px,5.6vw,64px)] leading-[0.98]">Forgot your <span className="hl">password</span>?</h1>
      <p className="m-0 leading-relaxed text-muted">It happens. Enter the email you signed up with and we'll send you a link to set a new one.</p>
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) send.mutate(email.trim())
        }}
      >
        <Field label="Email" error={email && !valid ? 'Enter a valid email' : undefined}>
          <Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <FormError message={send.error?.message} />
        <button type="submit" className="btn btn-go min-h-14.5 w-full text-[19px]" disabled={!valid || send.isPending}>
          {send.isPending ? 'Sending…' : 'Send reset link'}
        </button>
      </form>
      <p className="m-0 text-sm leading-relaxed text-subtle">
        Signed up with Google? You don't have a FairPoint password. Use the same button on the <Link to="/login" className="font-semibold text-brand">log in</Link> page.
      </p>
    </AuthLayout>
  )
}
