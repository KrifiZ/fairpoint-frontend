import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from '../shared/utils/api/client'
import type { Me } from '../shared/types/api'
import { meKey } from '../features/auth/useMe'
import { AuthLayout, Check, Field, FormError, Input, SocialButtons } from '../features/auth/components'

const schema = z.object({
  displayName: z.string().trim().min(1, 'Tell us what to call you').max(50, 'Keep it under 50 characters'),
  email: z.email('Enter a valid email'),
  password: z.string().min(10, 'Use at least 10 characters'),
  ageConfirmed: z.boolean().refine(Boolean, 'You need to be 18 or older'),
  termsAccepted: z.boolean().refine(Boolean, 'You need to accept the Terms'),
  productUpdates: z.boolean(),
})

type RegisterForm = z.infer<typeof schema>

// ponytail: length-only strength, swap for zxcvbn if weak passwords become a problem.
const STRENGTH = [
  { label: 'Type a password', color: '#EEEAFB' },
  { label: 'Too short', color: '#B0145F' },
  { label: 'Almost, 10 characters minimum', color: '#FF6FB5' },
  { label: 'Good', color: '#5C7CFF' },
  { label: 'Strong', color: '#3B2FD9' },
]
const strength = (n: number) => (n >= 14 ? 4 : n >= 10 ? 3 : n >= 6 ? 2 : n > 0 ? 1 : 0)

export default function RegisterPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const form = useForm<RegisterForm>({
    resolver: zodResolver(schema),
    defaultValues: { displayName: '', email: '', password: '', ageConfirmed: false, termsAccepted: false, productUpdates: false },
  })
  const { errors } = form.formState

  const signUp = useMutation({
    mutationFn: (data: RegisterForm) => api<Me>('/auth/register', { method: 'POST', json: data }),
    onSuccess: (me) => {
      qc.setQueryData(meKey, me)
      navigate('/verify')
    },
    onError: (e) =>
      e instanceof ApiError && e.status === 409
        ? form.setError('email', { message: 'That email already has an account. Log in instead?' })
        : form.setError('root', { message: e.message }),
  })

  const [password, age, terms] = useWatch({ control: form.control, name: ['password', 'ageConfirmed', 'termsAccepted'] })
  const level = strength(password.length)
  const ticked = age && terms

  return (
    <AuthLayout>
      <h1 className="m-0 font-display text-[clamp(44px,5.6vw,64px)] leading-[0.98]">
        Make an <span className="hl">account</span>.
      </h1>
      <p className="m-0 text-muted">Free to start. 3 arguments a month, no card needed.</p>

      <form noValidate onSubmit={form.handleSubmit((d) => signUp.mutate(d))} className="flex flex-col gap-5">
        <Field label="What should we call you?" error={errors.displayName?.message}>
          <Input autoComplete="given-name" aria-invalid={!!errors.displayName} {...form.register('displayName')} />
        </Field>
        <Field label="Email" error={errors.email?.message}>
          <Input type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register('email')} />
        </Field>
        <Field label="Password" error={errors.password?.message}>
          <Input type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...form.register('password')} />
          <span className="mt-0.5 grid grid-cols-4 gap-1" aria-hidden="true">
            {[1, 2, 3, 4].map((i) => (
              <i key={i} className="block h-2 rounded-[3px]" style={{ background: i <= level ? STRENGTH[level].color : STRENGTH[0].color }} />
            ))}
          </span>
          <span aria-live="polite" className={level < 3 ? 'text-[13px] text-rose' : 'text-[13px] text-brand'}>
            {STRENGTH[level].label}
          </span>
        </Field>

        <div className="flex flex-col gap-3 border-t-2 border-dashed border-dash pt-4.5">
          <Check {...form.register('ageConfirmed')} error={errors.ageConfirmed?.message}>I'm 18 or older.</Check>
          <Check {...form.register('termsAccepted')} error={errors.termsAccepted?.message}>
            I agree to the <Link to="/terms" className="font-semibold text-brand">Terms of Service</Link> and the{' '}
            <Link to="/terms#privacy" className="font-semibold text-brand">Privacy Policy</Link>.
          </Check>
          <Check {...form.register('productUpdates')}>
            Send me the odd product update. <span className="text-subtle">Optional</span>
          </Check>
        </div>

        <FormError message={errors.root?.message} />

        {ticked ? (
          <button type="submit" disabled={signUp.isPending} className="btn btn-go min-h-14.5 w-full text-[19px]">
            {signUp.isPending ? 'Creating account…' : 'Create account'}
          </button>
        ) : (
          <div className="flex min-h-14.5 items-center justify-center rounded-[14px] border-2 border-dashed border-[#A99BFF] font-semibold text-subtle">
            Tick both boxes to continue
          </div>
        )}
      </form>

      <SocialButtons verb="Sign up" />
      <span className="text-[15px] text-muted">
        Already have one? <Link to="/login" className="font-semibold text-brand">Log in</Link>
      </span>
    </AuthLayout>
  )
}
