import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useMutation } from '@tanstack/react-query'
import { api } from '../shared/utils/api/client'
import { AuthLayout, Field, FormError, Input, Strength } from '../features/auth/components'

/** From the reset email. Saving logs out every other device and sends a confirmation email. */
export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const email = params.get('email') ?? ''
  const token = params.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const save = useMutation({ mutationFn: () => api('/auth/reset-password', { method: 'POST', json: { email, token, password } }) })

  if (!email || !token)
    return (
      <AuthLayout>
        <FormError message="This reset link is incomplete. Open it again from the email, or ask for a new one." />
        <Link to="/forgot-password" className="font-semibold text-brand">Send a new link</Link>
      </AuthLayout>
    )
  if (save.isSuccess)
    return (
      <AuthLayout>
        <span className="text-xs font-semibold tracking-[0.08em] text-subtle">PASSWORD CHANGED</span>
        <h1 className="m-0 font-display text-[clamp(44px,5.6vw,64px)] leading-[0.98]">All <span className="hl">set</span>.</h1>
        <p className="m-0 leading-relaxed text-muted">
          Your new password works now. We've logged you out everywhere else and sent a confirmation email, in case this wasn't you.
        </p>
        <Link to="/login" className="btn btn-go min-h-14.5 w-full justify-center text-[19px]">Log in</Link>
      </AuthLayout>
    )

  const why = password.length < 10 ? 'At least 10 characters' : password !== again ? "The two passwords don't match" : null
  return (
    <AuthLayout>
      <h1 className="m-0 font-display text-[clamp(44px,5.6vw,64px)] leading-[0.98]">Set a new <span className="hl">password</span>.</h1>
      <p className="m-0 leading-relaxed text-muted">For <b className="text-ink">{email}</b>. Pick something you haven't used here before.</p>
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          if (!why) save.mutate()
        }}
      >
        <Field label="New password">
          <Input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Strength password={password} />
        </Field>
        <Field label="Type it again" error={again && again !== password ? "These don't match yet" : undefined}>
          <Input type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />
        </Field>
        <p className="m-0 text-sm text-subtle">Saving logs you out on every other device.</p>
        <FormError message={save.error?.message} />
        {why ? (
          <div className="flex min-h-14.5 items-center justify-center rounded-[14px] border-2 border-dashed border-[#A99BFF] font-semibold text-subtle">{why}</div>
        ) : (
          <button type="submit" className="btn btn-go min-h-14.5 w-full text-[19px]" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save new password'}
          </button>
        )}
      </form>
      <span className="text-[15px] text-muted">Link expired? <Link to="/forgot-password" className="font-semibold text-brand">Send a new one</Link>.</span>
    </AuthLayout>
  )
}
