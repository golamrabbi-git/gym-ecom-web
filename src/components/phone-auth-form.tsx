import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { authApi } from '@/lib/endpoints'
import { errorMessage, fieldErrors } from '@/lib/format'
import type { User } from '@/lib/types'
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

function FieldError({ message }: { message?: string }) {
  return message ? <p className="text-[13px] text-destructive">{message}</p> : null
}

interface Props {
  onSuccess?: (user: User, isNew: boolean) => void
  /** Wording for the final button, e.g. "Continue to checkout". */
  submitLabel?: string
}

export function PhoneAuthForm({ onSuccess, submitLabel }: Props) {
  const [step, setStep] = useState<Step>({ kind: 'phone' })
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
        <Input
          id="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="01712345678"
          autoFocus
         
          aria-invalid={!!errors.phone}
          {...register('phone')}
        />
        <FieldError message={errors.phone?.message} />
        <p className="text-[12px] text-muted-foreground">We'll use it for your account and delivery updates.</p>
      </div>
      <Button type="submit" size="lg" className="mt-2 w-full" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="animate-spin" />}
        Continue
      </Button>
    </form>
  )
}

function PhoneSummary({ phone, onBack, note }: { phone: string; onBack: () => void; note: string }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-[10px] border border-border px-4 py-3 text-[14px]">
      <div className="flex flex-col gap-0.5">
        <span className="tabular-nums">{phone}</span>
        <span className="text-[13px] text-muted-foreground">{note}</span>
      </div>
      <Button type="button" variant="link" size="sm" onClick={onBack}>
        Change
      </Button>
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
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          autoFocus
         
          aria-invalid={!!errors.password}
          {...register('password')}
        />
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
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', password: '', email: '' },
  })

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
        <Input
          id="new-password"
          type="password"
          autoComplete="new-password"
         
          aria-invalid={!!errors.password}
          {...register('password')}
        />
        {errors.password ? (
          <FieldError message={errors.password.message} />
        ) : (
          <p className="text-[12px] text-muted-foreground">8 or more characters, with a letter and a digit.</p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email (optional)</Label>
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
