import { Link, useNavigate, useSearchParams } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../shared/utils/api/client'
import type { Me } from '../shared/types/api'
import { meKey } from '../features/auth/useMe'
import { AuthLayout, FormError } from '../features/auth/components'

/**
 * Opened from the login link email. Logging in takes a click, not just opening the page: mail scanners open links
 * to check them, and would use up the one-time link before its owner gets there.
 */
export default function LoginLinkPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const returnTo = params.get('returnTo') ?? '/court'
  const confirm = useMutation({
    mutationFn: () => api<Me>('/auth/login-link/confirm', { method: 'POST', json: { id: params.get('id'), secret: params.get('secret') } }),
    onSuccess: (me) => {
      qc.setQueryData(meKey, me)
      // Same rule as the API: only a path on this site.
      navigate(/^\/(?![/\\])/.test(returnTo) ? returnTo : '/court', { replace: true })
    },
  })
  return (
    <AuthLayout>
      <h1 className="m-0 font-display text-[clamp(44px,5.6vw,64px)] leading-[0.98]">Log in to <span className="hl">vote</span>.</h1>
      <p className="m-0 leading-relaxed text-muted">This link logs you in once. If this is your first time, it also makes your account.</p>
      <FormError message={confirm.error?.message} />
      {confirm.error ? (
        <Link to="/court" className="font-semibold text-brand">Back to the court to ask for a new link</Link>
      ) : (
        <button type="button" className="btn btn-go min-h-14.5 w-full text-[19px]" disabled={confirm.isPending} onClick={() => confirm.mutate()}>
          {confirm.isPending ? 'Logging in…' : 'Log in'}
        </button>
      )}
    </AuthLayout>
  )
}
