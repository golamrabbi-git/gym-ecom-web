import { forwardRef, useEffect, useState, type ComponentProps } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowRight, Check, Eye, EyeOff, Loader2, Phone } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { authApi } from '@/lib/endpoints'
import { displayPhone, errorMessage, fieldErrors } from '@/lib/format'
import type { User } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

// Phone first: a known number asks for the password, a new one creates the account.
// Mirrors the API rules; the API stays the source of truth and its field errors are shown too.

const phoneSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(1, 'Enter your phone number')
    .regex(/^\+?[\d\s-]{8,20}$/, 'Enter a valid phone number, e.g. 01712345678'),
})
const loginSchema = z.object({ password: z.string().min(1, 'Enter your password') })
const registerSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(50, 'At most 50 characters'),
  password: z
    .string()
    .min(8, 'At least 8 characters')
    .max(72, 'At most 72 characters')
    .regex(/[A-Za-z]/, 'Include at least one letter')
    .regex(/\d/, 'Include at least one digit'),
  email: z.union([z.literal(''), z.email('Enter a valid email or leave it empty')]),
})

type Step = { kind: 'phone' } | { kind: 'login'; phone: string } | { kind: 'register'; phone: string }
export type AuthStep = Step['kind']

// The password rules, shown as a live checklist while choosing one.
const PASSWORD_RULES = [
  { label: '8 or more characters', test: (v: string) => v.length >= 8 },
  { label: 'A letter', test: (v: string) => /[A-Za-z]/.test(v) },
  { label: 'A digit', test: (v: string) => /\d/.test(v) },
]

/** A password box with a show/hide button. */
const PasswordInput = forwardRef<HTMLInputElement, ComponentProps<'input'>>(function PasswordInput({ className, ...props }, ref) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Input ref={ref} type={visible ? 'text' : 'password'} className={cn('pr-12', className)} {...props} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-graphite"
      >
        {visible ? <EyeOff className="size-4 stroke-[1.5]" /> : <Eye className="size-4 stroke-[1.5]" />}
      </button>
    </div>
  )
})

function FieldError({ message }: { message?: string }) {
  return message ? <p className="text-[13px] text-destructive">{message}</p> : null
}

interface Props {
  onSuccess?: (user: User, isNew: boolean) => void
  /** Wording for the final button, e.g. "Continue to checkout". */
  submitLabel?: string
  /** Told when the form moves between the phone, login and sign-up steps. */
  onStepChange?: (step: AuthStep) => void
}

export function PhoneAuthForm({ onSuccess, submitLabel, onStepChange }: Props) {
  const [step, setStep] = useState<Step>({ kind: 'phone' })
  useEffect(() => onStepChange?.(step.kind), [step.kind, onStepChange])
  const back = () => setStep({ kind: 'phone' })

  if (step.kind === 'phone') return <PhoneStep onNext={setStep} />
  if (step.kind === 'login') {
    return <LoginStep phone={step.phone} onBack={back} onSuccess={(u) => onSuccess?.(u, false)} submitLabel={submitLabel} />
  }
  return <RegisterStep phone={step.phone} onBack={back} onSuccess={(u) => onSuccess?.(u, true)} submitLabel={submitLabel} />
}

function PhoneStep({ onNext }: { onNext: (step: Step) => void }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof phoneSchema>>({ resolver: zodResolver(phoneSchema), defaultValues: { phone: '' } })

  const onSubmit = async ({ phone }: z.infer<typeof phoneSchema>) => {
    try {
      const { exists } = await authApi.checkPhone(phone)
      onNext({ kind: exists ? 'login' : 'register', phone })
    } catch (err) {
      setError('phone', { message: fieldErrors(err).find((d) => d.field === 'phone')?.message ?? errorMessage(err) })
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="phone">Phone number</Label>
        <div className="relative">
          <Phone className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 stroke-[1.5] text-muted-foreground" />
          <Input
            id="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="01712345678"
            autoFocus
            className="pl-11"
            aria-invalid={!!errors.phone}
            {...register('phone')}
          />
        </div>
        <FieldError message={errors.phone?.message} />
        <p className="text-[12px] text-muted-foreground">We'll use it for your account and delivery updates.</p>
      </div>
      <Button type="submit" size="lg" className="mt-2 w-full" disabled={isSubmitting}>
        Continue
        {isSubmitting ? <Loader2 className="animate-spin" /> : <ArrowRight />}
      </Button>
    </form>
  )
}

function PhoneSummary({ phone, onBack, note }: { phone: string; onBack: () => void; note: string }) {
  return (
    <div className="flex items-center gap-3 rounded-[15px] bg-muted p-3 text-[14px]">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white">
        <Phone className="size-4 stroke-[1.5] text-ember" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="font-medium tabular-nums">{displayPhone(phone)}</span>
        <span className="text-[12px] text-muted-foreground">{note}</span>
      </div>
      <button type="button" onClick={onBack} className="accent-link shrink-0 pr-1 text-[13px]">
        Change
      </button>
    </div>
  )
}

interface StepProps {
  phone: string
  onBack: () => void
  onSuccess: (user: User) => void
  submitLabel?: string
}

function LoginStep({ phone, onBack, onSuccess, submitLabel }: StepProps) {
  const { login } = useAuth()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema), defaultValues: { password: '' } })

  const onSubmit = async ({ password }: z.infer<typeof loginSchema>) => {
    try {
      onSuccess(await login(phone, password))
    } catch (err) {
      setError('password', { message: errorMessage(err) })
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      <PhoneSummary phone={phone} onBack={onBack} note="Welcome back! Enter your password." />
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Password</Label>
        <PasswordInput id="password" autoComplete="current-password" autoFocus aria-invalid={!!errors.password} {...register('password')} />
        <FieldError message={errors.password?.message} />
      </div>
      <Button type="submit" size="lg" className="mt-2 w-full" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="animate-spin" />}
        {submitLabel ?? 'Log in'}
      </Button>
    </form>
  )
}

const REGISTER_FIELDS = ['name', 'password', 'email'] as const

function RegisterStep({ phone, onBack, onSuccess, submitLabel }: StepProps) {
  const { register: signUp } = useAuth()
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting, isSubmitted },
  } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', password: '', email: '' },
  })
  const password = useWatch({ control, name: 'password' })

  const onSubmit = async ({ name, password, email }: z.infer<typeof registerSchema>) => {
    try {
      onSuccess(await signUp({ name, phone, password, ...(email && { email }) }))
    } catch (err) {
      const known = fieldErrors(err).filter((d): d is { field: (typeof REGISTER_FIELDS)[number]; message: string } =>
        (REGISTER_FIELDS as readonly string[]).includes(d.field),
      )
      known.forEach((d) => setError(d.field, { message: d.message }))
      if (!known.length) setError('root', { message: errorMessage(err) })
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      <PhoneSummary phone={phone} onBack={onBack} note="New here? Create your account in seconds." />
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Your name</Label>
        <Input id="name" autoComplete="name" autoFocus aria-invalid={!!errors.name} {...register('name')} />
        <FieldError message={errors.name?.message} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="new-password">Choose a password</Label>
        <PasswordInput id="new-password" autoComplete="new-password" aria-invalid={!!errors.password} {...register('password')} />
        <ul className="flex flex-wrap gap-x-4 gap-y-1 pt-0.5" aria-label="Password needs">
          {PASSWORD_RULES.map(({ label, test }) => {
            const ok = test(password)
            return (
              <li
                key={label}
                className={cn(
                  'flex items-center gap-1.5 text-[12px] transition-colors',
                  ok ? 'text-graphite' : isSubmitted ? 'text-destructive' : 'text-muted-foreground',
                )}
              >
                <span
                  className={cn(
                    'flex size-3.5 items-center justify-center rounded-full transition-colors',
                    ok ? 'bg-ember' : 'border border-current',
                  )}
                >
                  {ok && <Check className="size-2.5 stroke-[3] text-graphite" />}
                </span>
                {label}
              </li>
            )
          })}
        </ul>
        {/* Errors the checklist doesn't cover, e.g. too long, or one from the API. */}
        {PASSWORD_RULES.every((r) => r.test(password)) && <FieldError message={errors.password?.message} />}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">
          Email <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register('email')} />
        <FieldError message={errors.email?.message} />
      </div>
      {errors.root && <p className="text-[13px] text-destructive">{errors.root.message}</p>}
      <Button type="submit" size="lg" className="mt-2 w-full" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="animate-spin" />}
        {submitLabel ?? 'Create account'}
      </Button>
    </form>
  )
}
