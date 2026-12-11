import { useEffect, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AlertCircle, Banknote, Check, CreditCard, Loader2, Lock, MapPin, ShieldCheck, ShoppingBag, Truck } from 'lucide-react'
import { ApiError } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { useCart } from '@/lib/cart-context'
import { ordersApi } from '@/lib/endpoints'
import { displayPhone, errorMessage, fieldErrors, formatTaka, initials } from '@/lib/format'
import { deliveryCharge } from '@/lib/orders'
import type { Cart, CartLine, CheckoutOptions, User } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { ProductImage } from '@/components/product-image'
import { PhoneAuthForm } from '@/components/phone-auth-form'

type StepState = 'done' | 'current' | 'todo'

const STEPS = ['Your details', 'Delivery', 'Payment'] as const
const FORM_ID = 'checkout-form'

const schema = z.object({
  name: z.string().trim().min(1, "Enter the recipient's name").max(50, 'At most 50 characters'),
  phone: z
    .string()
    .trim()
    .min(1, 'Enter a phone number the courier can call')
    .regex(/^\+?[\d\s-]{8,20}$/, 'Enter a valid phone number, e.g. 01712345678'),
  district: z.string().min(1, 'Choose a district'),
  area: z.string().trim().min(2, 'Enter your area or thana').max(80, 'At most 80 characters'),
  street: z.string().trim().min(5, 'Enter your house, road and block').max(200, 'At most 200 characters'),
  note: z.string().trim().max(200, 'At most 200 characters'),
})
type FormValues = z.infer<typeof schema>
const FIELDS = ['name', 'phone', 'district', 'area', 'street', 'note'] as const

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
              states[i] === 'todo' && 'bg-muted text-muted-foreground',
            )}
          >
            {states[i] === 'done' ? <Check className="size-4" /> : i + 1}
          </span>
          <span className={cn('hidden text-[14px] sm:inline', states[i] === 'todo' ? 'text-muted-foreground' : 'text-graphite')}>{label}</span>
          {i < STEPS.length - 1 && <span className={cn('h-px flex-1', states[i] === 'done' ? 'bg-graphite' : 'bg-border')} aria-hidden />}
        </li>
      ))}
    </ol>
  )
}

function StepPanel({ n, title, state, children }: { n: number; title: string; state: StepState; children: ReactNode }) {
  return (
    <section aria-label={title} className={cn('flex flex-col gap-5 rounded-[20px] p-6 sm:p-8', state === 'todo' ? 'bg-muted/60' : 'bg-muted')}>
      <div className="flex items-center justify-between gap-3">
        <h2
          className={cn(
            'flex items-center gap-3 text-[23px] leading-[1.18] font-light tracking-[-0.037em]',
            state === 'todo' && 'text-muted-foreground',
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

function Field({ id, label, optional, error, hint, children, className }: {
  id: string
  label: string
  optional?: boolean
  error?: string
  hint?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <Label htmlFor={id}>
        {label} {optional && <span className="font-normal text-muted-foreground">(optional)</span>}
      </Label>
      {children}
      {error ? <p className="text-[13px] text-destructive">{error}</p> : hint && <p className="text-[12px] text-muted-foreground">{hint}</p>}
    </div>
  )
}

export function CheckoutPage() {
  const { status, user } = useAuth()
  const { cart, isLoading } = useCart()
  const options = useQuery({ queryKey: ['checkout-options'], queryFn: ordersApi.checkoutOptions, staleTime: 10 * 60_000 })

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

  if (status === 'authenticated' && user) return <SignedInCheckout user={user} cart={cart} options={options.data} />
  return <GuestCheckout cart={cart} />
}

function Heading({ states }: { states: StepState[] }) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[36px] leading-[1.04] font-extralight tracking-[-0.052em] sm:text-[52px] sm:tracking-[-0.056em]">Checkout</h1>
      <Progress states={states} />
    </div>
  )
}

/** Step 1 for guests: phone, then password or sign-up. Steps 2 and 3 open once they're in. */
function GuestCheckout({ cart }: { cart: Cart }) {
  const states: StepState[] = ['current', 'todo', 'todo']
  return (
    <div className="flex flex-col gap-8">
      <Heading states={states} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex flex-col gap-4">
          <StepPanel n={1} title="Your details" state="current">
            <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div className="rounded-[15px] bg-white p-5 sm:p-6">
                <PhoneAuthForm
                  submitLabel="Continue"
                  onSuccess={(u, isNew) => toast.success(isNew ? `Welcome, ${u.name}! Your account is ready.` : `Welcome back, ${u.name}!`)}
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
          </StepPanel>
          <StepPanel n={2} title="Delivery address" state="todo">
            <p className="flex items-center gap-2 text-[14px] text-muted-foreground">
              <MapPin className="size-4 stroke-[1.5]" /> Add your address after you continue.
            </p>
          </StepPanel>
          <StepPanel n={3} title="Payment" state="todo">
            <p className="flex items-center gap-2 text-[14px] text-muted-foreground">
              <Banknote className="size-4 stroke-[1.5]" /> Pay in cash when your order arrives.
            </p>
          </StepPanel>
        </div>
        <Summary cart={cart} delivery={null} footer={<p className="text-center text-[12px] text-muted-foreground">Continue with your phone number to place the order.</p>} />
      </div>
    </div>
  )
}

function SignedInCheckout({ user, cart, options }: { user: User; cart: Cart; options: CheckoutOptions | undefined }) {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const lastAddress = useQuery({ queryKey: ['orders', 'last-address'], queryFn: ordersApi.lastAddress, staleTime: Infinity })

  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: user.name, phone: displayPhone(user.phone), district: '', area: '', street: '', note: '' },
  })

  // Fill in the address from the last order, unless the customer has started typing.
  const saved = lastAddress.data?.address
  useEffect(() => {
    if (!saved || isDirty) return
    reset({ name: saved.name, phone: displayPhone(saved.phone), district: saved.district, area: saved.area, street: saved.street, note: saved.note ?? '' })
    // Only when the saved address arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved])

  const district = watch('district')
  const charge = options && district ? deliveryCharge(options.delivery, district, cart.subtotal) : null

  const onSubmit = async ({ note, ...address }: FormValues) => {
    try {
      const { order } = await ordersApi.place({ ...address, ...(note && { note }) })
      navigate(`/account/orders/${order.number}`, { replace: true, state: { placed: true } })
      queryClient.setQueryData(['cart', 'user'], { items: [], itemCount: 0, subtotal: 0, hasIssues: false, updatedAt: null } satisfies Cart)
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.details.some((d) => d.message === 'cart_changed')) {
        toast.error(err.message)
        await queryClient.invalidateQueries({ queryKey: ['cart'] })
        navigate('/cart')
        return
      }
      const known = fieldErrors(err)
        .map((d) => ({ ...d, field: d.field.replace(/^address\./, '') }))
        .filter((d): d is { field: (typeof FIELDS)[number]; message: string } => (FIELDS as readonly string[]).includes(d.field))
      known.forEach((d) => setError(d.field, { message: d.message }))
      if (!known.length) toast.error(errorMessage(err))
    }
  }

  const states: StepState[] = ['done', 'current', 'current']

  return (
    <div className="flex flex-col gap-8">
      <Heading states={states} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex flex-col gap-4">
          <StepPanel n={1} title="Your details" state="done">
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
          </StepPanel>

          <StepPanel n={2} title="Delivery address" state="current">
            <form id={FORM_ID} onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5 rounded-[15px] bg-white p-5 sm:grid-cols-2 sm:p-6">
              {saved && !isDirty && (
                <p className="flex items-center gap-2 text-[13px] text-muted-foreground sm:col-span-2">
                  <MapPin className="size-4 shrink-0 stroke-[1.5] text-ember" /> Filled in from your last order. Change anything you need.
                </p>
              )}
              <Field id="name" label="Recipient's name" error={errors.name?.message}>
                <Input id="name" autoComplete="name" aria-invalid={!!errors.name} {...register('name')} />
              </Field>
              <Field id="phone" label="Phone" error={errors.phone?.message} hint="The courier calls this number.">
                <Input id="phone" type="tel" autoComplete="tel" aria-invalid={!!errors.phone} {...register('phone')} />
              </Field>
              <Field id="district" label="District" error={errors.district?.message}>
                <Controller
                  control={control}
                  name="district"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange} disabled={!options}>
                      <SelectTrigger id="district" className="w-full" aria-invalid={!!errors.district} onBlur={field.onBlur}>
                        <SelectValue placeholder={options ? 'Choose a district' : 'Loading…'} />
                      </SelectTrigger>
                      <SelectContent position="popper" className="max-h-80">
                        {options &&
                          Object.entries(options.divisions).map(([division, districts]) => (
                            <SelectGroup key={division}>
                              <SelectLabel>{division} division</SelectLabel>
                              {districts.map((d) => (
                                <SelectItem key={d} value={d}>
                                  {d}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
              <Field id="area" label="Area or thana" error={errors.area?.message}>
                <Input id="area" placeholder="e.g. Mirpur 10" autoComplete="address-level3" aria-invalid={!!errors.area} {...register('area')} />
              </Field>
              <Field id="street" label="Address" error={errors.street?.message} className="sm:col-span-2">
                <Input
                  id="street"
                  placeholder="House, road, block or landmark"
                  autoComplete="street-address"
                  aria-invalid={!!errors.street}
                  {...register('street')}
                />
              </Field>
              <Field id="note" label="Note for the courier" optional error={errors.note?.message} className="sm:col-span-2">
                <Textarea id="note" rows={2} placeholder="e.g. Call before coming" aria-invalid={!!errors.note} {...register('note')} />
              </Field>
            </form>
            {options && (
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Truck className="size-4 stroke-[1.5] text-ember" /> Inside Dhaka {formatTaka(options.delivery.insideDhaka)}
                </span>
                <span>Outside Dhaka {formatTaka(options.delivery.outsideDhaka)}</span>
                {options.delivery.freeOver > 0 && <span>Free over {formatTaka(options.delivery.freeOver)}</span>}
              </p>
            )}
          </StepPanel>

          <StepPanel n={3} title="Payment" state="current">
            <div className="flex flex-col gap-3" role="radiogroup" aria-label="Payment method">
              <div role="radio" aria-checked className="flex items-start gap-4 rounded-[15px] bg-white p-4 ring-[1.5px] ring-graphite">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-ember">
                  <Banknote className="size-5 stroke-[1.5] text-graphite" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-[16px] font-medium tracking-[-0.022em] text-inkwell">Cash on delivery</span>
                  <span className="text-[13px] text-muted-foreground">Pay the courier in cash when your order arrives. We'll call you to confirm the order first.</span>
                </span>
                <span className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full bg-graphite">
                  <Check className="size-3 text-white" />
                </span>
              </div>
              <div role="radio" aria-checked={false} aria-disabled className="flex items-start gap-4 rounded-[15px] bg-white/60 p-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted">
                  <CreditCard className="size-5 stroke-[1.5] text-muted-foreground" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex items-center gap-2 text-[16px] font-medium tracking-[-0.022em] text-muted-foreground">
                    Pay online
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium">Coming soon</span>
                  </span>
                  <span className="text-[13px] text-muted-foreground">bKash, Nagad, Rocket and cards.</span>
                </span>
              </div>
            </div>
          </StepPanel>
        </div>

        <Summary
          cart={cart}
          delivery={charge}
          footer={
            <>
              <Button type="submit" form={FORM_ID} size="lg" className="w-full" disabled={cart.hasIssues || isSubmitting || !options}>
                {isSubmitting ? <Loader2 className="animate-spin" /> : <Lock />}
                {isSubmitting ? 'Placing your order…' : 'Place order'}
              </Button>
              <p className="flex items-center justify-center gap-1.5 text-center text-[12px] text-muted-foreground">
                <ShieldCheck className="size-3.5 stroke-[1.5]" />
                {cart.hasIssues ? 'Review your cart to place the order.' : 'You pay nothing now: cash on delivery.'}
              </p>
            </>
          }
        />
      </div>
    </div>
  )
}

/** The order summary on the right. `delivery` is null until a district is chosen. */
function Summary({ cart, delivery, footer }: { cart: Cart; delivery: number | null; footer: ReactNode }) {
  return (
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
          <dd className={cn('tabular-nums', delivery === null && 'text-muted-foreground')}>
            {delivery === null ? 'Choose a district' : delivery === 0 ? 'Free' : formatTaka(delivery)}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Payment</dt>
          <dd>Cash on delivery</dd>
        </div>
        <div className="mt-1 flex items-baseline justify-between border-t border-border pt-3">
          <dt className="text-[16px] font-medium">Total</dt>
          <dd className="text-[23px] leading-none font-light tracking-[-0.037em] tabular-nums">{formatTaka(cart.subtotal + (delivery ?? 0))}</dd>
        </div>
      </dl>
      {footer}
    </aside>
  )
}
