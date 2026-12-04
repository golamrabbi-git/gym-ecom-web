import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AlertCircle, ArrowLeft, ArrowRight, BadgeCheck, Loader2, ShoppingBag, Smartphone, Truck } from 'lucide-react'
import { useCart } from '@/lib/cart-context'
import { catalogApi } from '@/lib/endpoints'
import { errorMessage, formatTaka } from '@/lib/format'
import type { Cart } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { CartLine } from '@/components/cart-line'
import { ProductCard } from '@/components/product-card'

const PROMISES = [
  { Icon: BadgeCheck, label: 'Genuine brands only' },
  { Icon: Truck, label: 'Delivery across Bangladesh' },
  { Icon: Smartphone, label: 'Check out with your phone number' },
]

/** What the customer saves against the "was" prices, for lines that have one. */
const savingsOf = (cart: Cart) =>
  cart.items.reduce(
    (sum, l) => (l.compareAtPrice && l.compareAtPrice > l.unitPrice && l.lineTotal ? sum + (l.compareAtPrice - l.unitPrice) * l.quantity : sum),
    0,
  )

export function CartPage() {
  const navigate = useNavigate()
  const { cart, isLoading, acceptPrices, clear } = useCart()
  const [accepting, setAccepting] = useState(false)

  if (isLoading || !cart) {
    return (
      <div className="flex flex-col gap-8">
        <Skeleton className="h-12 w-48" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="flex flex-col gap-3">
            <Skeleton className="h-36 rounded-[20px]" />
            <Skeleton className="h-36 rounded-[20px]" />
          </div>
          <Skeleton className="h-80 rounded-[20px]" />
        </div>
      </div>
    )
  }

  if (cart.items.length === 0) {
    return (
      <div className="flex flex-col gap-16">
        <div className="flex flex-col items-start gap-5 rounded-[20px] bg-muted p-8 sm:p-12">
          <span className="flex size-16 items-center justify-center rounded-full bg-white">
            <ShoppingBag className="size-7 stroke-[1.5] text-ember" />
          </span>
          <h1 className="text-[36px] leading-[1.04] font-extralight tracking-[-0.052em] sm:text-[52px] sm:tracking-[-0.056em]">Your cart is empty</h1>
          <p className="text-[16px] text-muted-foreground">Find the protein, creatine and supplements for your next session.</p>
          <Button asChild size="lg">
            <Link to="/products">Start shopping</Link>
          </Button>
        </div>
        <Suggestions title="Popular right now" />
      </div>
    )
  }

  const priceChanges = cart.items.some((i) => i.status === 'price_changed')
  const blocking = cart.items.some((i) => i.status !== 'ok' && i.status !== 'price_changed')
  const savings = savingsOf(cart)

  const onAccept = async () => {
    setAccepting(true)
    try {
      await acceptPrices()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setAccepting(false)
    }
  }

  return (
    <div className="flex flex-col gap-16">
      <div className="flex flex-col gap-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-[36px] leading-[1.04] font-extralight tracking-[-0.052em] sm:text-[52px] sm:tracking-[-0.056em]">
            Cart{' '}
            <span className="align-top text-[16px] font-normal tracking-normal text-muted-foreground tabular-nums sm:text-[20px]">
              ({cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'})
            </span>
          </h1>
          <Button variant="ghost" size="sm" onClick={() => clear().catch((err) => toast.error(errorMessage(err)))}>
            Clear cart
          </Button>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="flex flex-col gap-3">
            {cart.hasIssues && (
              <div className="flex flex-col gap-3 rounded-[20px] bg-accent p-4 text-[14px] sm:flex-row sm:items-center sm:px-5">
                <AlertCircle className="size-5 shrink-0 stroke-[1.5] text-ember" />
                <p className="flex-1">
                  {blocking ? 'Some items need your attention before you can check out.' : 'Some prices have changed since you added these items.'}
                </p>
                {priceChanges && (
                  <Button size="sm" onClick={onAccept} disabled={accepting}>
                    {accepting && <Loader2 className="animate-spin" />}
                    Accept new prices
                  </Button>
                )}
              </div>
            )}
            <ul className="flex flex-col gap-3">
              {cart.items.map((line) => (
                <CartLine key={line.variantId} line={line} />
              ))}
            </ul>
            <Link to="/products" className="accent-link mt-2 flex w-fit items-center gap-1.5 text-[14px]">
              <ArrowLeft className="size-4 stroke-[1.5]" /> Continue shopping
            </Link>
          </div>

          <aside className="flex flex-col gap-5 rounded-[20px] border border-graphite p-6 lg:sticky lg:top-24">
            <h2 className="text-[23px] leading-[1.18] font-light tracking-[-0.037em]">Order summary</h2>
            <dl className="flex flex-col gap-2.5 text-[14px]">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Subtotal ({cart.itemCount})</dt>
                <dd className="tabular-nums">{formatTaka(cart.subtotal)}</dd>
              </div>
              {savings > 0 && (
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">You save</dt>
                  <dd className="rounded-full bg-ember px-2.5 py-0.5 text-[12px] font-medium text-graphite tabular-nums">−{formatTaka(savings)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Delivery</dt>
                <dd className="text-muted-foreground">Calculated at checkout</dd>
              </div>
            </dl>
            <div className="flex items-baseline justify-between border-t border-border pt-4">
              <span className="text-[16px] font-medium">Total</span>
              <span className="text-[32px] leading-none font-light tracking-[-0.042em] tabular-nums">{formatTaka(cart.subtotal)}</span>
            </div>
            <Button size="lg" className="w-full" disabled={cart.hasIssues} onClick={() => navigate('/checkout')}>
              Checkout <ArrowRight />
            </Button>
            {cart.hasIssues && (
              <p className="-mt-2 text-center text-[12px] text-muted-foreground">
                {blocking ? 'Fix the highlighted items to check out.' : 'Accept the new prices to check out.'}
              </p>
            )}
            <ul className="flex flex-col gap-2.5 rounded-[15px] bg-muted p-4">
              {PROMISES.map(({ Icon, label }) => (
                <li key={label} className="flex items-center gap-2.5 text-[13px] text-graphite">
                  <Icon className="size-4 shrink-0 stroke-[1.5] text-ember" /> {label}
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>

      <Suggestions title="Add to your stack" exclude={cart.items.map((i) => i.productId)} />
    </div>
  )
}

/** Featured products, minus anything already in the cart. */
function Suggestions({ title, exclude = [] }: { title: string; exclude?: (string | null)[] }) {
  const { data } = useQuery({
    queryKey: ['products', 'featured'],
    queryFn: () => catalogApi.products({ featured: true, limit: 8 }),
    staleTime: 5 * 60_000,
  })
  const items = (data?.data ?? []).filter((p) => !exclude.includes(p.id)).slice(0, 4)
  if (!items.length) return null
  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-4">
        <h2 className="text-[32px] leading-[1.08] font-light tracking-[-0.042em]">{title}</h2>
        <Link to="/products" className="accent-link shrink-0 pb-1 text-[14px]">
          Shop all
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-4">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  )
}
