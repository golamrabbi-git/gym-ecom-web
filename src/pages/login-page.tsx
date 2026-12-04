import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { useAuth } from '@/lib/auth-context'
import { STORE_NAME } from '@/lib/format'
import { cn } from '@/lib/utils'
import { PhoneAuthForm, type AuthStep } from '@/components/phone-auth-form'

const HEADINGS: Record<AuthStep, { title: string; lead: string }> = {
  phone: { title: 'Log in or sign up', lead: `Enter your phone number to continue to ${STORE_NAME}.` },
  login: { title: 'Welcome back', lead: 'Enter your password to log in.' },
  register: { title: 'Create your account', lead: 'Just your name and a password. It takes a few seconds.' },
}

export function LoginPage() {
  const { status } = useAuth()
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/account'
  const [step, setStep] = useState<AuthStep>('phone')

  if (status === 'authenticated') return <Navigate to={from} replace />
  const heading = HEADINGS[step]

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-8 py-8 sm:py-16">
      {/* Step dots: phone, then password or sign-up. */}
      <div className="flex items-center gap-1.5" aria-hidden>
        <span className="h-1.5 w-8 rounded-full bg-ember" />
        <span className={cn('h-1.5 w-8 rounded-full transition-colors duration-300', step === 'phone' ? 'bg-border' : 'bg-ember')} />
      </div>

      <div key={step} className="flex flex-col gap-3 duration-300 animate-in fade-in slide-in-from-bottom-1">
        <h1 className="text-[36px] leading-[1.04] font-extralight tracking-[-0.052em] sm:text-[52px] sm:tracking-[-0.056em]">{heading.title}</h1>
        <p className="text-[16px] tracking-[-0.022em] text-muted-foreground">{heading.lead}</p>
      </div>

      <PhoneAuthForm
        onStepChange={setStep}
        onSuccess={(user, isNew) => {
          toast.success(isNew ? `Welcome, ${user.name}! Your account is ready.` : `Welcome back, ${user.name}!`)
          navigate(from, { replace: true })
        }}
      />

      <p className="text-[12px] leading-[1.5] text-muted-foreground">
        No account yet? Enter your number above and we'll set one up. Just browsing?{' '}
        <Link to="/products" className="accent-link text-graphite">
          Keep shopping
        </Link>
        .
      </p>
    </div>
  )
}
