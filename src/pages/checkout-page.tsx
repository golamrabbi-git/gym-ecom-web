import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AlertCircle, Banknote, Check, CreditCard, Loader2, Lock, MapPin, Plus, ShieldCheck, ShoppingBag, TicketPercent, Truck, X } from 'lucide-react'
import { ApiError } from '@/lib/api'
import {
  ADDRESS_FIELDS,
  addressFormSchema,
  blankAddress,
  oneLine,
  toAddressInput,
  useCheckoutOptions,
  type AddressFormValues,
} from '@/lib/address-form'
import { useAuth } from '@/lib/auth-context'
import { useCart } from '@/lib/cart-context'
import { addressesApi, ordersApi, type PlaceOrderInput } from '@/lib/endpoints'
import { displayPhone, errorMessage, fieldErrors, formatTaka, initials } from '@/lib/format'
import { deliveryCharge, MAX_ADDRESSES } from '@/lib/orders'
import type { Cart, CartLine, User } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { AddressFields } from '@/components/address-fields'
import { ProductImage } from '@/components/product-image'
import { PhoneAuthForm } from '@/components/phone-auth-form'

type StepState = 'done' | 'current' | 'todo'

const STEPS = ['Your details', 'Delivery', 'Payment'] as const
const FORM_ID = 'checkout-form'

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

export function CheckoutPage() {
  const { status, user } = useAuth()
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

  if (status === 'authenticated' && user) return <SignedInCheckout user={user} cart={cart} />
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

function SignedInCheckout({ user, cart }: { user: User; cart: Cart }) {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: options } = useCheckoutOptions()
  const book = useQuery({ queryKey: ['addresses'], queryFn: async () => (await addressesApi.list()).addresses })
  const addresses = book.data ?? []

  // An address id, or 'new'. Until the customer picks, the default (listed first) is chosen.
  const [choice, setChoice] = useState<string | null>(null)
  const selected = addresses.find((a) => a.id === (choice ?? addresses[0]?.id)) ?? null
  const isNew = !selected
  const [saveNew, setSaveNew] = useState(true)
  const [placing, setPlacing] = useState(false)
  const bookFull = addresses.length >= MAX_ADDRESSES

  const form = useForm<AddressFormValues>({ resolver: zodResolver(addressFormSchema), defaultValues: blankAddress(user) })
  const typedDistrict = useWatch({ control: form.control, name: 'district' })
  const district = selected ? selected.district : typedDistrict

  // A coupon is checked against the current cart, and again whenever the subtotal changes.
  const [couponCode, setCouponCode] = useState<string | null>(null)
  const couponCheck = useQuery({
    queryKey: ['coupon-check', couponCode, cart.subtotal],
    queryFn: () => ordersApi.checkCoupon(couponCode!),
    enabled: !!couponCode,
    retry: false,
  })
  const coupon = couponCode && couponCheck.data ? couponCheck.data : null
  const discount = coupon?.discount ?? 0
  // Free delivery is judged on what the items cost after the discount (as the API does).
  const charge = options && district ? deliveryCharge(options.delivery, district, cart.subtotal - discount) : null

  const place = async (body: PlaceOrderInput) => {
    setPlacing(true)
    try {
      const { order } = await ordersApi.place(body)
      navigate(`/account/orders/${order.number}`, { replace: true, state: { placed: true } })
      queryClient.setQueryData(['cart', 'user'], { items: [], itemCount: 0, subtotal: 0, hasIssues: false, updatedAt: null } satisfies Cart)
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
      if ('address' in body && body.saveAddress) void queryClient.invalidateQueries({ queryKey: ['addresses'] })
    } catch (err) {
      setPlacing(false)
      const reason =
        err instanceof ApiError
          ? err.details.find((d) => d.field === 'cart' || d.field === 'total' || d.field === 'addressId' || d.field === 'couponCode')
          : undefined
      if (reason?.field === 'couponCode') {
        // The coupon stopped applying (used up, expired...): show why next to it, without the discount.
        void queryClient.invalidateQueries({ queryKey: ['coupon-check'] })
        toast.error(reason.message)
        return
      }
      if (reason?.field === 'cart') {
        toast.error((err as ApiError).message)
        await queryClient.invalidateQueries({ queryKey: ['cart'] })
        navigate('/cart')
        return
      }
      if (reason?.field === 'total') {
        // The delivery rates or the discount changed: show the new total and let the customer place it again.
        toast.error((err as ApiError).message)
        void queryClient.invalidateQueries({ queryKey: ['checkout-options'] })
        void queryClient.invalidateQueries({ queryKey: ['coupon-check'] })
        return
      }
      if (reason?.field === 'addressId') {
        toast.error((err as ApiError).message)
        setChoice(null)
        void queryClient.invalidateQueries({ queryKey: ['addresses'] })
        return
      }
      const known = fieldErrors(err)
        .map((d) => ({ ...d, field: d.field.replace(/^address\./, '') }))
        .filter((d): d is { field: (typeof ADDRESS_FIELDS)[number]; message: string } => (ADDRESS_FIELDS as readonly string[]).includes(d.field))
      known.forEach((d) => form.setError(d.field, { message: d.message }))
      if (!known.length) toast.error(errorMessage(err))
    }
  }

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    const expectedTotal = charge === null ? undefined : cart.subtotal - discount + charge
    const extra = { expectedTotal, ...(coupon && { couponCode: coupon.coupon.code }) }
    if (selected) {
      e.preventDefault()
      void place({ addressId: selected.id, ...extra })
      return
    }
    void form.handleSubmit((values) => place({ address: toAddressInput(values), saveAddress: saveNew && !bookFull, ...extra }))(e)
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
            <form id={FORM_ID} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
              {book.isPending ? (
                <Skeleton className="h-28 rounded-[15px]" />
              ) : (
                addresses.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Delivery address">
                    {addresses.map((a) => (
                      <AddressChoice key={a.id} checked={selected?.id === a.id} onSelect={() => setChoice(a.id)}>
                        <span className="flex items-center gap-2">
                          <span className="truncate text-[15px] font-medium tracking-[-0.02em] text-inkwell">{a.label ?? a.name}</span>
                          {a.isDefault && <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-graphite">Default</span>}
                        </span>
                        <span className="line-clamp-2 text-[13px] text-muted-foreground">{oneLine(a)}</span>
                        <span className="text-[13px] text-muted-foreground tabular-nums">
                          {a.label ? `${a.name} · ` : ''}
                          {displayPhone(a.phone)}
                        </span>
                      </AddressChoice>
                    ))}
                    <AddressChoice checked={isNew} onSelect={() => setChoice('new')}>
                      <span className="flex items-center gap-2 text-[15px] font-medium tracking-[-0.02em] text-inkwell">
                        <Plus className="size-4 stroke-[1.5] text-ember" /> New address
                      </span>
                      <span className="text-[13px] text-muted-foreground">Deliver somewhere else</span>
                    </AddressChoice>
                  </div>
                )
              )}

              {!book.isPending && isNew && (
                <div className="flex flex-col gap-5 rounded-[15px] bg-white p-5 sm:p-6">
                  <AddressFields form={form} options={options} idPrefix="checkout" />
                  {bookFull ? (
                    <p className="text-[13px] text-muted-foreground">Your address book is full, so this address won't be saved.</p>
                  ) : (
                    <label className="flex w-fit cursor-pointer items-center gap-2.5 text-[14px] text-graphite">
                      <input type="checkbox" checked={saveNew} onChange={(e) => setSaveNew(e.target.checked)} className="size-4 accent-ember" />
                      Save to my addresses
                    </label>
                  )}
                </div>
              )}
            </form>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[13px] text-muted-foreground">
              {options && (
                <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="flex items-center gap-1.5">
                    <Truck className="size-4 stroke-[1.5] text-ember" /> Inside Dhaka {formatTaka(options.delivery.insideDhaka)}
                  </span>
                  <span>Outside Dhaka {formatTaka(options.delivery.outsideDhaka)}</span>
                  {options.delivery.freeOver > 0 && <span>Free over {formatTaka(options.delivery.freeOver)}</span>}
                </span>
              )}
              {addresses.length > 0 && (
                <Link to="/account/addresses" className="accent-link text-graphite">
                  Manage addresses
                </Link>
              )}
            </div>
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
          discount={discount}
          coupon={
            <CouponBox
              applied={coupon ? { code: coupon.coupon.code, discount } : null}
              checking={couponCheck.isFetching}
              error={couponCode && couponCheck.isError ? errorMessage(couponCheck.error) : null}
              onApply={setCouponCode}
              onRemove={() => setCouponCode(null)}
            />
          }
          footer={
            <>
              <Button
                type="submit"
                form={FORM_ID}
                size="lg"
                className="w-full"
                disabled={cart.hasIssues || placing || !options || book.isPending || (!!couponCode && couponCheck.isFetching)}
              >
                {placing ? <Loader2 className="animate-spin" /> : <Lock />}
                {placing ? 'Placing your order…' : 'Place order'}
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

/** A selectable address card (radio). */
function AddressChoice({ checked, onSelect, children }: { checked: boolean; onSelect: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
      className={cn(
        'relative flex min-h-24 flex-col gap-1 rounded-[15px] bg-white p-4 pr-10 text-left transition-shadow',
        checked ? 'ring-[1.5px] ring-graphite' : 'hover:ring-1 hover:ring-border',
      )}
    >
      {children}
      <span
        className={cn(
          'absolute top-4 right-4 flex size-5 items-center justify-center rounded-full',
          checked ? 'bg-graphite' : 'border border-border',
        )}
      >
        {checked && <Check className="size-3 text-white" />}
      </span>
    </button>
  )
}

/** The coupon field in the summary: type a code and apply it, or see the applied one with a remove button. */
function CouponBox({
  applied,
  checking,
  error,
  onApply,
  onRemove,
}: {
  applied: { code: string; discount: number } | null
  checking: boolean
  error: string | null
  onApply: (code: string) => void
  onRemove: () => void
}) {
  const [input, setInput] = useState('')
  if (applied) {
    return (
      <div className="flex items-center gap-3 rounded-[15px] bg-accent px-4 py-3 text-[14px]">
        <TicketPercent className="size-4 shrink-0 stroke-[1.5] text-ember" />
        <span className="min-w-0 flex-1">
          <span className="font-medium tracking-wide">{applied.code}</span>{' '}
          <span className="text-muted-foreground">applied · you save {formatTaka(applied.discount)}</span>
        </span>
        <button type="button" onClick={onRemove} className="rounded-full p-1 text-muted-foreground hover:text-inkwell" aria-label={`Remove coupon ${applied.code}`}>
          <X className="size-4" />
        </button>
      </div>
    )
  }
  const apply = () => {
    const code = input.trim().toUpperCase()
    if (code) onApply(code)
  }
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            // Enter applies the code instead of placing the order.
            if (e.key === 'Enter') {
              e.preventDefault()
              apply()
            }
          }}
          placeholder="Coupon code"
          aria-label="Coupon code"
          aria-invalid={!!error}
          className="h-11 min-w-0 flex-1 rounded-full border border-border bg-white px-4 text-[14px] uppercase outline-none placeholder:normal-case focus-visible:border-graphite aria-invalid:border-destructive"
        />
        <Button type="button" variant="outline" className="h-11" onClick={apply} disabled={!input.trim() || checking}>
          {checking && <Loader2 className="animate-spin" />}
          Apply
        </Button>
      </div>
      {error && <p className="px-1 text-[13px] text-destructive">{error}</p>}
    </div>
  )
}

/** The order summary on the right. `delivery` is null until a district is chosen. */
function Summary({
  cart,
  delivery,
  discount = 0,
  coupon,
  footer,
}: {
  cart: Cart
  delivery: number | null
  discount?: number
  coupon?: ReactNode
  footer: ReactNode
}) {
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

      {coupon}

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
        {discount > 0 && (
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Discount</dt>
            <dd className="tabular-nums">−{formatTaka(discount)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Payment</dt>
          <dd>Cash on delivery</dd>
        </div>
        <div className="mt-1 flex items-baseline justify-between border-t border-border pt-3">
          <dt className="text-[16px] font-medium">Total</dt>
          <dd className="text-[23px] leading-none font-light tracking-[-0.037em] tabular-nums">{formatTaka(cart.subtotal - discount + (delivery ?? 0))}</dd>
        </div>
      </dl>
      {footer}
    </aside>
  )
}
