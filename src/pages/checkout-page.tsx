import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { AlertCircle, Check, CreditCard, Lock, MapPin, ShieldCheck, ShoppingBag } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { useCart } from '@/lib/cart-context'
import { displayPhone, formatTaka, initials } from '@/lib/format'
import type { CartLine } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ProductImage } from '@/components/product-image'
import { PhoneAuthForm } from '@/components/phone-auth-form'

type StepState = 'done' | 'current' | 'soon'

const STEPS = ['Your details', 'Delivery', 'Payment'] as const

/** The three steps across the top: done ones are ticked, the current one is orange. */
function Progress({ states }: { states: StepState[] }) {
  return (
    <ol className="flex items-center gap-2 sm:gap-3">
      {STEPS.map((label, i) => (
        <li key={label} className="flex flex-1 items-center gap-2 sm:gap-3">
          <span
            className={cn(
              'flex size-8 shrink-0 items-center justify-center rounded-full text-[13px] font-medium',
              states[i] === 'done' && 'bg-graphite text-white',
              states[i] === 'current' && 'bg-ember text-graphite',
              states[i] === 'soon' && 'bg-muted text-muted-foreground',
            )}
          >
            {states[i] === 'done' ? <Check className="size-4" /> : i + 1}
          </span>
          <span className={cn('hidden text-[14px] sm:inline', states[i] === 'soon' ? 'text-muted-foreground' : 'text-graphite')}>{label}</span>
          {i < STEPS.length - 1 && (
            <span className={cn('h-px flex-1', states[i] === 'done' ? 'bg-graphite' : 'bg-border')} aria-hidden />
          )}
        </li>
      ))}
    </ol>
  )
}

function StepPanel({ n, title, state, children }: { n: number; title: string; state: StepState; children: ReactNode }) {
  return (
    <section
      aria-label={title}
      className={cn('flex flex-col gap-5 rounded-[20px] p-6 sm:p-8', state === 'soon' ? 'bg-muted/60' : 'bg-muted')}
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          className={cn(
            'flex items-center gap-3 text-[23px] leading-[1.18] font-light tracking-[-0.037em]',
            state === 'soon' && 'text-muted-foreground',
          )}
        >
          <span className="text-[13px] font-medium tracking-normal text-muted-foreground tabular-nums">0{n}</span>
          {title}
        </h2>
        {state === 'done' && (
          <span className="flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[12px] font-medium text-graphite">
            <Check className="size-3.5 text-ember" /> Done
          </span>
        )}
        {state === 'soon' && <span className="rounded-full bg-white px-3 py-1 text-[12px] font-medium text-muted-foreground">Coming soon</span>}
      </div>
      {children}
    </section>
  )
}

/** A line in the order summary: thumbnail with a quantity bubble, name, options and total. */
function OrderLine({ line }: { line: CartLine }) {
  const problem = line.status !== 'ok'
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="relative shrink-0">
        <ProductImage
          src={line.image}
          alt={line.title ?? 'Unavailable item'}
          className={cn('size-14 rounded-[12px] bg-white', (line.status === 'unavailable' || line.status === 'out_of_stock') && 'grayscale')}
        />
        <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-graphite px-1 text-[11px] font-medium text-white tabular-nums">
          {line.quantity}
        </span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="line-clamp-1 text-[14px] font-medium tracking-[-0.019em] text-inkwell">{line.title ?? 'Unavailable item'}</span>
        <span className="truncate text-[12px] text-muted-foreground">{[line.weight, line.flavour].filter(Boolean).join(' · ')}</span>
        {problem && (
          <span className={cn('text-[12px]', line.status === 'price_changed' ? 'text-graphite' : 'text-destructive')}>
            {line.status === 'price_changed' ? 'Price changed' : 'Needs attention'}
          </span>
        )}
      </span>
      <span className="shrink-0 text-[14px] tabular-nums">{line.lineTotal ? formatTaka(line.lineTotal) : '—'}</span>
    </li>
  )
}

export function CheckoutPage() {
  const { status, user, logout } = useAuth()
  const { cart, isLoading } = useCart()

  if (status === 'loading' || isLoading || !cart) {
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <Skeleton className="h-96 rounded-[20px]" />
        <Skeleton className="h-96 rounded-[20px]" />
      </div>
    )
  }

  if (cart.items.length === 0) {
    return (
      <div className="flex flex-col items-start gap-5 rounded-[20px] bg-muted p-8 sm:p-12">
        <ShoppingBag className="size-10 stroke-[1.5] text-ember" />
        <h1 className="text-[36px] leading-[1.04] font-extralight tracking-[-0.052em] sm:text-[52px] sm:tracking-[-0.056em]">Your cart is empty</h1>
        <p className="text-[16px] text-muted-foreground">Add something to your cart to check out.</p>
        <Button asChild size="lg">
          <Link to="/products">Start shopping</Link>
        </Button>
      </div>
    )
  }

  const signedIn = status === 'authenticated' && !!user
  const states: StepState[] = [signedIn ? 'done' : 'current', 'soon', 'soon']

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-6">
        <h1 className="text-[36px] leading-[1.04] font-extralight tracking-[-0.052em] sm:text-[52px] sm:tracking-[-0.056em]">Checkout</h1>
        <Progress states={states} />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex flex-col gap-4">
          <StepPanel n={1} title="Your details" state={states[0]}>
            {signedIn ? (
              <div className="flex flex-wrap items-center gap-4 rounded-[15px] bg-white p-4">
                <Avatar className="size-12">
                  {user.avatar && <AvatarImage src={user.avatar} alt="" />}
                  <AvatarFallback className="bg-ember text-[14px] text-graphite">{initials(user.name)}</AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[16px] font-medium tracking-[-0.022em] text-inkwell">{user.name}</span>
                  <span className="text-[13px] text-muted-foreground tabular-nums">{displayPhone(user.phone)}</span>
                </div>
                <Button variant="ghost" size="sm" onClick={logout}>
                  Not you? Log out
                </Button>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <div className="rounded-[15px] bg-white p-5 sm:p-6">
                  <PhoneAuthForm
                    submitLabel="Continue"
                    onSuccess={(u, isNew) =>
                      toast.success(isNew ? `Welcome, ${u.name}! Your account is ready.` : `Welcome back, ${u.name}!`)
                    }
                  />
                </div>
                <ul className="flex flex-col gap-3 text-[14px] text-graphite">
                  {[
                    'Enter your phone number to continue.',
                    "Shopped with us before? We'll ask for your password.",
                    "New here? Add your name and a password and we'll create your account.",
                    'Your cart comes with you either way.',
                  ].map((t) => (
                    <li key={t} className="flex gap-2.5">
                      <Check className="mt-0.5 size-4 shrink-0 stroke-[1.5] text-ember" />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </StepPanel>

          <StepPanel n={2} title="Delivery address" state={states[1]}>
            <p className="flex items-center gap-2 text-[14px] text-muted-foreground">
              <MapPin className="size-4 stroke-[1.5]" /> You'll add your address here once ordering opens.
            </p>
          </StepPanel>

          <StepPanel n={3} title="Payment" state={states[2]}>
            <p className="flex items-center gap-2 text-[14px] text-muted-foreground">
              <CreditCard className="size-4 stroke-[1.5]" /> Cash on delivery and online payment are coming soon.
            </p>
          </StepPanel>
        </div>

        <aside className="flex flex-col gap-4 rounded-[20px] border border-graphite p-6 lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[23px] leading-[1.18] font-light tracking-[-0.037em]">
              Your order <span className="text-[14px] tracking-normal text-muted-foreground">({cart.itemCount})</span>
            </h2>
            <Link to="/cart" className="accent-link text-[14px]">
              Edit cart
            </Link>
          </div>

          {cart.hasIssues && (
            <p className="flex items-start gap-2 rounded-[15px] bg-accent p-3 text-[13px]">
              <AlertCircle className="mt-0.5 size-4 shrink-0 stroke-[1.5] text-ember" />
              <span>
                Some items need attention.{' '}
                <Link to="/cart" className="accent-link">
                  Review your cart
                </Link>
              </span>
            </p>
          )}

          <ul className="-mr-2 max-h-80 divide-y divide-border overflow-y-auto pr-2">
            {cart.items.map((line) => (
              <OrderLine key={line.variantId} line={line} />
            ))}
          </ul>

          <dl className="flex flex-col gap-2 rounded-[15px] bg-muted p-4 text-[14px]">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="tabular-nums">{formatTaka(cart.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Delivery</dt>
              <dd className="text-muted-foreground">Set with your address</dd>
            </div>
            <div className="mt-1 flex items-baseline justify-between border-t border-border pt-3">
              <dt className="text-[16px] font-medium">Total</dt>
              <dd className="text-[23px] leading-none font-light tracking-[-0.037em] tabular-nums">{formatTaka(cart.subtotal)}</dd>
            </div>
          </dl>

          <Button size="lg" className="w-full" disabled>
            <Lock /> Place order
          </Button>
          <p className="flex items-center justify-center gap-1.5 text-center text-[12px] text-muted-foreground">
            <ShieldCheck className="size-3.5 stroke-[1.5]" />
            {signedIn ? 'Ordering opens soon. Your cart is saved to your account.' : 'Ordering opens soon.'}
          </p>
        </aside>
      </div>
    </div>
  )
}
