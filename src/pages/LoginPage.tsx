import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useLocation, useNavigate, useSearchParams, type Location } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from '../shared/utils/api/client'
import type { Me } from '../shared/types/api'
import { meKey } from '../features/auth/useMe'
import { AuthLayout, Check, Field, FormError, Input, SocialButtons } from '../features/auth/components'

const schema = z.object({
  email: z.email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
  rememberMe: z.boolean(),
})

type LoginForm = z.infer<typeof schema>

function loginError(e: Error) {
  if (!(e instanceof ApiError)) return e.message
  if (e.status === 401) return "That email and password don't match."
  if (e.status === 423) return 'Too many tries. Your account is locked for 15 minutes. Try again later or reset your password.'
  return e.message
}

export default function LoginPage() {
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: Location } | null)?.from
  const qc = useQueryClient()
  // The API sends failed Google sign-ins back here as ?error=external.
  const externalError =
    useSearchParams()[0].get('error') === 'external' ? "Google sign-in didn't work. Try again, or use your email and password." : undefined
  const [showPassword, setShowPassword] = useState(false)
  const form = useForm<LoginForm>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '', rememberMe: true },
  })
  const { errors } = form.formState

  const login = useMutation({
    mutationFn: (data: LoginForm) => api<Me>('/auth/login', { method: 'POST', json: data }),
    onSuccess: (me) => {
      qc.setQueryData(meKey, me)
      navigate(from ? `${from.pathname}${from.search}` : '/arguments', { replace: true })
    },
    onError: (e) => form.setError('root', { message: loginError(e) }),
  })

  return (
    <AuthLayout>
      <h1 className="m-0 font-display text-[clamp(44px,5.6vw,64px)] leading-[0.98]">
        Welcome <span className="hl">back</span>.
      </h1>
      <p className="m-0 text-muted">Log in to see your arguments and vote in the court.</p>

      <form noValidate onSubmit={form.handleSubmit((d) => login.mutate(d))} className="flex flex-col gap-5">
        <Field label="Email" error={errors.email?.message}>
          <Input type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register('email')} />
        </Field>
        <Field
          label={
            <span className="flex justify-between">
              Password
              <Link to="/forgot-password" className="text-sm text-brand">Forgot it?</Link>
            </span>
          }
          error={errors.password?.message}
        >
          <span className="relative block">
            <Input
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              className="pr-19"
              {...form.register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-pressed={showPassword}
              className="absolute top-2 right-2 min-h-9 cursor-pointer rounded-lg bg-[#EEEAFB] px-3 text-[13px] font-semibold text-ink"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </span>
        </Field>
        <Check {...form.register('rememberMe')}>Keep me logged in on this device</Check>

        <FormError message={errors.root?.message ?? externalError} />

        <button type="submit" disabled={login.isPending} className="btn btn-go min-h-14.5 w-full text-[19px]">
          {login.isPending ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <SocialButtons verb="Continue" />
      <span className="text-[15px] text-muted">
        New to FairPoint? <Link to="/register" className="font-semibold text-brand">Create an account</Link>
      </span>
    </AuthLayout>
  )
}
