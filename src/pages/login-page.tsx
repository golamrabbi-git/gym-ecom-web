import { Navigate, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { useAuth } from '@/lib/auth-context'
import { STORE_NAME } from '@/lib/format'
import { PhoneAuthForm } from '@/components/phone-auth-form'

export function LoginPage() {
  const { status } = useAuth()
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/account'

  if (status === 'authenticated') return <Navigate to={from} replace />

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-8 py-12">
      <div className="flex flex-col gap-3">
        <h1 className="text-[36px] leading-[1.04] font-extralight tracking-[-0.052em] sm:text-[52px] sm:tracking-[-0.056em]">Log in or sign up</h1>
        <p className="text-[16px] tracking-[-0.022em] text-muted-foreground">Use your phone number to continue to {STORE_NAME}.</p>
      </div>
      <div className="rounded-[10px] border border-graphite p-6 sm:p-8">
        <PhoneAuthForm
          onSuccess={(user, isNew) => {
            toast.success(isNew ? `Welcome, ${user.name}! Your account is ready.` : `Welcome back, ${user.name}!`)
            navigate(from, { replace: true })
          }}
        />
      </div>
    </div>
  )
}
