import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../shared/utils/api/client'
import type { Usage } from '../shared/types/api'
import { forgetSession, meKey, useMe } from '../features/auth/useMe'
import { useStripeRedirect } from '../features/billing/billing'
import { FormError } from '../features/auth/components'

export default function SettingsPage() {
  const me = useMe().data
  const qc = useQueryClient()
  const navigate = useNavigate()
  const usage = useQuery({ queryKey: ['usage'], queryFn: () => api<Usage>('/me/usage') }).data
  const [closing, setClosing] = useState(false)
  const portal = useStripeRedirect('/billing/portal')
  // Back from Stripe Checkout. The plan changes when Stripe's webhook arrives, usually within seconds: ask again until then.
  const welcome = new URLSearchParams(location.search).get('pro') === 'welcome'
  useEffect(() => {
    if (!welcome || me?.plan === 'Pro') return
    const t = setInterval(() => {
      qc.invalidateQueries({ queryKey: meKey })
      qc.invalidateQueries({ queryKey: ['usage'] })
    }, 2000)
    return () => clearInterval(t)
  }, [welcome, me?.plan, qc])
  const reset = useMutation({ mutationFn: () => api('/auth/forgot-password', { method: 'POST', json: { email: me?.email } }) })
  const close = useMutation({
    mutationFn: () => api('/me', { method: 'DELETE' }),
    onSuccess: () => {
      navigate('/', { replace: true })
      forgetSession(qc)
    },
  })

  // Gone for a moment after closing the account, before the redirect lands.
  if (!me) return null
  return (
    <main className="mx-auto flex max-w-200 flex-col gap-10 px-4 pt-11 pb-28 sm:px-6">
      <h1 className="m-0 font-display text-[clamp(44px,6vw,72px)] leading-none font-normal">Your <span className="hl">account</span>.</h1>

      <Section title="Profile">
        <Row label="Name">{me.displayName}</Row>
        <Row label="Email">{me.email} {me.emailVerifiedAt ? <span className="text-sm text-subtle">· verified</span> : <Link to="/verify" className="text-sm font-semibold text-brand">· verify</Link>}</Row>
      </Section>

      <Section title="Plan">
        {welcome && (
          <p className="m-0 rounded-xl bg-[#C8FFE9] px-4 py-3 font-semibold text-[#0E5E4F]" role="status">
            {me.plan === 'Pro' ? "You're Pro now. Thank you!" : 'Payment received. Switching you to Pro…'}
          </p>
        )}
        <Row label={me.plan === 'Pro' ? 'Pro' : 'Free'}>
          {usage?.limit != null ? `${usage.used} of ${usage.limit} arguments used this month` : `${usage?.used ?? 0} arguments this month`}
        </Row>
        {me.plan === 'Pro' ? (
          <button type="button" className="btn btn-ghost self-start" disabled={portal.isPending} onClick={() => portal.mutate()}>
            {portal.isPending ? 'Opening…' : 'Manage subscription'}
          </button>
        ) : (
          <Link to="/pricing" className="self-start font-semibold text-brand">See Pro</Link>
        )}
        <FormError message={portal.error?.message} />
      </Section>

      <Section title="Emails">
        <Row label="What we email you about"><Link to="/notifications#email" className="font-semibold text-brand">Change email settings</Link></Row>
      </Section>

      <Section title="Password">
        {reset.isSuccess ? (
          <p className="m-0 text-muted">A link to set a new password is on its way to {me.email}. It works for 30 minutes.</p>
        ) : (
          <button type="button" className="btn btn-ghost self-start" disabled={reset.isPending} onClick={() => reset.mutate()}>
            Email me a link to change it
          </button>
        )}
        <p className="m-0 text-sm text-subtle">Signed up with Google? You have no FairPoint password; the link email tells you so.</p>
      </Section>

      <Section title="Close account" danger>
        <p className="m-0 leading-relaxed text-muted">
          Your account is hidden at once and its court cases leave the court. Your arguments, scripts, verdicts and court cases are
          then deleted for good, within 30 days. This can't be undone.
        </p>
        {closing ? (
          <div className="flex flex-wrap gap-2.5">
            <button type="button" className="btn btn-ghost border-rose text-rose" disabled={close.isPending} onClick={() => close.mutate()}>
              {close.isPending ? 'Closing…' : 'Yes, close my account'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setClosing(false)}>Keep it</button>
          </div>
        ) : (
          <button type="button" className="btn btn-ghost self-start border-rose text-rose" onClick={() => setClosing(true)}>Close my account</button>
        )}
        <FormError message={close.error?.message} />
      </Section>
    </main>
  )
}

function Section({ title, danger, children }: { title: string; danger?: boolean; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3.5 border-t-2 border-dashed border-line pt-5">
      <h2 className={`m-0 font-display text-2xl font-normal ${danger ? 'text-rose' : ''}`}>{title}</h2>
      {children}
    </section>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap justify-between gap-2">
      <span className="font-semibold">{label}</span>
      <span className="text-muted">{children}</span>
    </div>
  )
}
