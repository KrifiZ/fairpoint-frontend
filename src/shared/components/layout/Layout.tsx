import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router'
import { useLogout, useMe } from '../../../features/auth/useMe'
import { cn } from '../../lib/utils'
import { NotificationBell } from '../../../features/notifications/components'

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-logo text-[22px] tracking-tight text-ink">
      <svg width="28" height="28" viewBox="0 0 100 100" aria-hidden="true">
        <path d="M50 0 C54 36 64 46 100 50 C64 54 54 64 50 100 C46 64 36 54 0 50 C36 46 46 36 50 0Z" fill="#FF6FB5" stroke="#1B1440" strokeWidth="4" />
      </svg>
      fairpoint
    </Link>
  )
}

const navLink = ({ isActive }: { isActive: boolean }) => cn('text-[15px] font-semibold', isActive ? 'text-rose' : 'text-ink hover:text-brand')

function Navbar() {
  const { data: me } = useMe()
  const logout = useLogout()

  return (
    <header className="relative z-10 py-4.5">
      <div className="mx-auto max-w-300 px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3.5 rounded-3xl border-[1.5px] border-ink/14 bg-white py-2.25 pr-2.5 pl-5.5 shadow-[0_10px_24px_-20px_rgba(27,20,64,0.45)] md:rounded-full">
          <Logo />
          <nav aria-label="Main" className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {me ? (
              <>
                <NavLink to="/arguments" className={navLink}>My arguments</NavLink>
                <NavLink to="/court" className={navLink}>Public court</NavLink>
                <NavLink to="/settings" className={navLink}>Account</NavLink>
                <NotificationBell />
                <button type="button" onClick={() => logout.mutate()} className="cursor-pointer text-[15px] font-semibold text-ink hover:text-brand">
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/#how" className={navLink({ isActive: false })}>How it works</Link>
                <NavLink to="/court" className={navLink}>Public court</NavLink>
                <Link to="/#pricing" className={navLink({ isActive: false })}>Pricing</Link>
                <NavLink to="/login" className={navLink}>Log in</NavLink>
              </>
            )}
            <Link to="/new" className="inline-flex min-h-10.5 items-center rounded-[14px] bg-brand px-4.5 font-display text-[15px] text-white">
              Start an argument
            </Link>
          </nav>
        </div>
      </div>
    </header>
  )
}

export function Layout() {
  return (
    <div className="min-h-screen overflow-x-hidden">
      <Navbar />
      <Outlet />
    </div>
  )
}

/** Gate for routes that need a session; `verified` also requires a verified email (start an argument, vote). */
export function RequireAuth({ verified = false }: { verified?: boolean }) {
  const { data: me, isPending } = useMe()
  const location = useLocation()

  if (isPending) return null
  if (!me) return <Navigate to="/login" replace state={{ from: location }} />
  if (verified && !me.emailVerifiedAt) return <Navigate to="/verify" replace />
  return <Outlet />
}
