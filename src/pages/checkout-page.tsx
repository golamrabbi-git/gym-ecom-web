import { Link } from 'react-router'
import { toast } from 'sonner'
import { useAuth } from '@/lib/auth-context'
import { useCart } from '@/lib/cart-context'
import { displayPhone, formatTaka } from '@/lib/format'
import { CheckCircle2, CreditCard, Lock, MapPin } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { CartLine } from '@/components/cart-line'
import { PhoneAuthForm } from '@/components/phone-auth-form'

function Step({ n, title, done, children, muted }: { n: number; title: string; done?: boolean; muted?: boolean; children: React.ReactNode }) {
  return (
    <section className={cn('flex flex-col gap-4 rounded-[10px] border p-6', muted ? 'border-border text-muted-foreground' : 'border-graphite')}>
      <h2 className="flex items-center gap-3 text-[23px] leading-[1.18] font-light tracking-[-0.037em]">
        {done ? (
          <CheckCircle2 className="size-7 stroke-[1.5] text-ember" />
        ) : (
          <span
            className={cn(
              'flex size-7 items-center justify-center rounded-full text-[13px] font-medium tracking-normal',
              muted ? 'bg-muted text-muted-foreground' : 'bg-ember text-graphite',
            )}
          >
            {n}
          </span>
        )}
        {title}
      </h2>
      {children}
    </section>
  )
}

export function CheckoutPage() {
  const { status, user, logout } = useAuth()
  const { cart, isLoading } = useCart()

  if (status === 'loading' || isLoading || !cart) {
    return (
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    )
  }

  if (cart.items.length === 0) {
    return (
      <div className="flex flex-col items-start gap-5 py-20">
        <h1 className="text-[36px] leading-[1.04] font-extralight tracking-[-0.052em] sm:text-[52px] sm:tracking-[-0.056em]">Your cart is empty</h1>
        <Button asChild size="lg">
          <Link to="/products">Start shopping</Link>
        </Button>
      </div>
    )
  }

  const signedIn = status === 'authenticated' && user

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-[36px] leading-[1.04] font-extralight tracking-[-0.052em] sm:text-[52px] sm:tracking-[-0.056em]">Checkout</h1>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex flex-col gap-4">
          <Step n={1} title="Your details" done={!!signedIn}>
            {signedIn ? (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[14px]">
                <div className="flex flex-col gap-0.5">
                  <span className="font-medium text-graphite">{user.name}</span>
                  <span className="text-muted-foreground tabular-nums">{displayPhone(user.phone)}</span>
                </div>
                <Button variant="ghost" size="sm" onClick={logout}>
                  Not you? Log out
                </Button>
              </div>
            ) : (
              <div className="max-w-sm">
                <p className="mb-5 text-[14px] text-muted-foreground">
                  Enter your phone number. If you've shopped with us before, we'll ask for your password; if not, we'll create your
                  account.
                </p>
                <PhoneAuthForm
                  submitLabel="Continue"
                  onSuccess={(u, isNew) => toast.success(isNew ? `Welcome, ${u.name}! Your account is ready.` : `Welcome back, ${u.name}!`)}
                />
              </div>
            )}
          </Step>

          <Step n={2} title="Delivery address" muted>
            <p className="flex items-center gap-2 text-[14px]">
              <MapPin className="size-4 stroke-[1.5]" /> Coming soon.
            </p>
          </Step>

          <Step n={3} title="Payment" muted>
            <p className="flex items-center gap-2 text-[14px]">
              <CreditCard className="size-4 stroke-[1.5]" /> Cash on delivery and online payment are coming soon.
            </p>
          </Step>
        </div>

        <aside className="flex h-fit flex-col gap-4 rounded-[10px] border border-graphite p-6 lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[23px] leading-[1.18] font-light tracking-[-0.037em]">Your order</h2>
            <Link to="/cart" className="accent-link text-[14px]">
              Edit cart
            </Link>
          </div>
          {cart.hasIssues && (
            <p className="rounded-[10px] border-[1.5px] border-apricot p-3 text-[14px]">
              Some items need attention.{' '}
              <Link to="/cart" className="accent-link">
                Review your cart
              </Link>
              .
            </p>
          )}
          <ul className="max-h-96 divide-y divide-border overflow-y-auto border-y border-border">
            {cart.items.map((line) => (
              <CartLine key={line.variantId} line={line} readOnly />
            ))}
          </ul>
          <dl className="flex flex-col gap-2 text-[14px]">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="tabular-nums">{formatTaka(cart.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Delivery</dt>
              <dd className="text-muted-foreground">Set with your address</dd>
            </div>
          </dl>
          <div className="flex items-baseline justify-between border-t border-border pt-4 text-[16px] font-medium">
            <span>Total</span>
            <span className="tabular-nums">{formatTaka(cart.subtotal)}</span>
          </div>
          <Button size="lg" className="w-full" disabled>
            <Lock /> Place order
          </Button>
          <p className="text-center text-[12px] text-muted-foreground">
            {signedIn ? 'Ordering opens soon. Your cart is saved to your account.' : 'Ordering opens soon.'}
          </p>
        </aside>
      </div>
    </div>
  )
}
