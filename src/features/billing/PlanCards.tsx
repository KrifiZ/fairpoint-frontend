import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from '../../shared/lib/utils'
import { useMe } from '../auth/useMe'
import { FormError } from '../auth/components'
import { FREE_FEATURES, PRO_FEATURES, PRO_PRICE, useStripeRedirect } from './billing'

const cta = 'mx-7.5 mb-7.5 flex min-h-13.5 cursor-pointer items-center justify-center rounded-[14px] font-display text-lg transition-transform hover:-translate-y-0.5 disabled:cursor-wait'

/** Free and Pro side by side. The buttons follow who is looking: a visitor, a free account, or Pro. */
export function PlanCards() {
  const me = useMe().data
  const checkout = useStripeRedirect('/billing/checkout')
  const portal = useStripeRedirect('/billing/portal')
  const pro = me?.plan === 'Pro'

  const proCta = !me ? (
    <Link to="/register" className={cn(cta, 'bg-pink text-ink')}>Start free, go Pro any time</Link>
  ) : pro ? (
    <button type="button" className={cn(cta, 'bg-pink text-ink')} disabled={portal.isPending} onClick={() => portal.mutate()}>
      {portal.isPending ? 'Opening…' : 'Manage subscription'}
    </button>
  ) : !me.emailVerifiedAt ? (
    <Link to="/verify" className={cn(cta, 'bg-pink text-ink')}>Verify your email to go Pro</Link>
  ) : (
    <button type="button" className={cn(cta, 'bg-pink text-ink')} disabled={checkout.isPending} onClick={() => checkout.mutate()}>
      {checkout.isPending ? 'Opening Stripe…' : `Go Pro for ${PRO_PRICE}`}
    </button>
  )

  return (
    <div className="mx-auto flex w-full max-w-220 flex-col gap-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-6">
        <Plan
          name="Free"
          note={<span className="text-sm text-subtle">{me && !pro ? 'your plan' : 'for trying it out'}</span>}
          price="€0"
          features={FREE_FEATURES}
          cta={me ? <span className={cn(cta, 'border-2 border-dashed border-ink/30 text-subtle')}>{pro ? 'Included' : 'Your plan'}</span>
            : <Link to="/register" className={cn(cta, 'border-2 border-ink text-ink')}>Start free</Link>}
        />
        <Plan
          dark
          name="Pro"
          note={<span className="rounded-full bg-pink px-3 py-1 text-[13px] font-semibold text-ink">{pro ? 'your plan' : 'for frequent flyers'}</span>}
          price={PRO_PRICE}
          features={PRO_FEATURES}
          cta={proCta}
        />
      </div>
      <FormError message={checkout.error?.message ?? portal.error?.message} />
    </div>
  )
}

function Plan({ dark, name, note, price, features, cta }: { dark?: boolean; name: string; note: ReactNode; price: string; features: string[]; cta: ReactNode }) {
  return (
    <div className={cn('flex flex-col overflow-hidden rounded-[28px] border-2 border-ink', dark ? 'bg-ink text-white' : 'bg-white')}>
      <div className="flex flex-col gap-3.5 px-7.5 pt-7.5 pb-6">
        <div className="flex items-center justify-between gap-3">
          <h3 className="m-0 font-logo text-base font-normal">{name}</h3>
          {note}
        </div>
        <div className="flex items-baseline gap-2">
          <span className={cn('font-display leading-none', dark ? 'text-[52px]' : 'text-[68px]')}>{price}</span>
          <span className={cn('text-[15px]', dark ? 'text-[#CFCBF0]' : 'text-subtle')}>/ month</span>
        </div>
      </div>
      <ul className={cn('m-0 flex flex-1 list-none flex-col gap-3 border-t-2 border-dashed px-7.5 py-6', dark ? 'border-white/40' : 'border-ink')}>
        {features.map((f) => (
          <li key={f} className="flex items-start gap-3">
            <span aria-hidden="true" className={cn('mt-2.75 h-0.5 w-3.5 flex-none', dark ? 'bg-pink' : 'bg-brand')} />
            {f}
          </li>
        ))}
      </ul>
      {cta}
    </div>
  )
}

