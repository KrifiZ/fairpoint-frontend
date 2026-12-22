import type { ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from '../../shared/lib/utils'

export function Field({ label, error, children }: { label: ReactNode; error?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-2 text-sm font-semibold text-muted">
      {label}
      {children}
      {error && <span className="text-[13px] text-rose">{error}</span>}
    </label>
  )
}

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      {...props}
      className={cn(
        'min-h-13 w-full rounded-xl border-[1.5px] border-line bg-white px-4 text-base font-normal text-ink outline-none focus:border-brand focus:ring-3 focus:ring-haze aria-invalid:border-rose',
        className,
      )}
    />
  )
}

export function Check({ children, error, ...props }: ComponentProps<'input'> & { error?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-normal">
      <input type="checkbox" {...props} className="mt-0.5 size-5 flex-none accent-brand" />
      <span>
        {children}
        {error && <span className="block text-[13px] font-semibold text-rose">{error}</span>}
      </span>
    </label>
  )
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p role="alert" className="m-0 rounded-xl border-[1.5px] border-blush bg-[#FFF0F7] px-4 py-3 text-[15px] font-semibold text-rose">
      {message}
    </p>
  )
}

/** Google sign-in: a full-page redirect through the API, which sets the cookie and comes back. */
export function SocialButtons({ verb }: { verb: string }) {
  return (
    <>
      <div className="flex items-center gap-3 text-[13px] font-semibold text-subtle before:flex-1 before:border-t-2 before:border-dashed before:border-dash after:flex-1 after:border-t-2 after:border-dashed after:border-dash">
        or
      </div>
      <a href="/api/auth/external/google" className="btn btn-ghost w-full">{verb} with Google</a>
      {/* A first Google sign-in creates the account, so this stands in for the register ticks. */}
      <p className="m-0 text-[13px] text-subtle">
        By continuing with Google you confirm you're 18 or older and agree to the{' '}
        <Link to="/terms" className="font-semibold text-brand">Terms</Link> and{' '}
        <Link to="/terms#privacy" className="font-semibold text-brand">Privacy Policy</Link>.
      </p>
    </>
  )
}

/** The dark "Why an account?" panel next to the login and register forms. */
export function AuthAside() {
  return (
    <aside className="flex min-w-0 flex-[1_1_380px] flex-col justify-between gap-7 rounded-[22px] bg-ink p-9 text-white">
      <span className="text-xs font-semibold tracking-[0.08em] text-blush uppercase">Why an account?</span>
      <div className="flex flex-col gap-2.5 text-[15px] text-ink">
        <p className="m-0 max-w-4/5 self-end rounded-[14px_4px_14px_14px] bg-[#DCE1FF] px-3.5 py-2.5">so who won the thermostat thing</p>
        <p className="m-0 max-w-4/5 self-start rounded-[4px_14px_14px_14px] bg-[#FFE0EF] px-3.5 py-2.5">log in and check, it's saved under My arguments</p>
      </div>
      <ul className="m-0 flex list-none flex-col gap-3 p-0 text-base leading-normal">
        {['Your scripts and verdicts stay in one place.', 'One account means one vote in the public court.', 'We email you when a verdict is ready.'].map((t) => (
          <li key={t} className="flex gap-2.5">
            <b className="text-pink">—</b>
            {t}
          </li>
        ))}
      </ul>
      <span className="text-[13px] text-[#CFCBF0]">Only the person recording needs an account. Your partner doesn't.</span>
    </aside>
  )
}

/** Two-column auth page: the form card and the aside. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto max-w-300 px-4 pt-10 pb-24 sm:px-6">
      <div className="flex flex-wrap items-stretch gap-8">
        <div className="card flex min-w-0 flex-[1_1_460px] flex-col gap-5 p-6 sm:p-9">{children}</div>
        <AuthAside />
      </div>
    </main>
  )
}

// ponytail: length-only strength, swap for zxcvbn if weak passwords become a problem.
const STRENGTH = [
  { label: 'Type a password', color: '#EEEAFB' },
  { label: 'Too short', color: '#B0145F' },
  { label: 'Almost, 10 characters minimum', color: '#FF6FB5' },
  { label: 'Good', color: '#5C7CFF' },
  { label: 'Strong', color: '#3B2FD9' },
]
const strength = (n: number) => (n >= 14 ? 4 : n >= 10 ? 3 : n >= 6 ? 2 : n > 0 ? 1 : 0)

/** Four bars and a word for how long the password is. The API asks for 10 characters. */
export function Strength({ password }: { password: string }) {
  const level = strength(password.length)
  return (
    <>
      <span className="mt-0.5 grid grid-cols-4 gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <i key={i} className="block h-2 rounded-[3px]" style={{ background: i <= level ? STRENGTH[level].color : STRENGTH[0].color }} />
        ))}
      </span>
      <span aria-live="polite" className={level < 3 ? 'text-[13px] text-rose' : 'text-[13px] text-brand'}>
        {STRENGTH[level].label}
      </span>
    </>
  )
}
