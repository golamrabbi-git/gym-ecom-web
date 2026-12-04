import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { AlertCircle, ArrowRight, Loader2, ShoppingBag } from 'lucide-react'
import { useCart } from '@/lib/cart-context'
import { errorMessage, formatTaka } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { CartLine } from '@/components/cart-line'

export function CartPage() {
  const navigate = useNavigate()
  const { cart, isLoading, acceptPrices, clear } = useCart()
  const [accepting, setAccepting] = useState(false)

  if (isLoading || !cart) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    )
  }

  if (cart.items.length === 0) {
    return (
      <div className="flex flex-col items-start gap-5 py-20">
        <ShoppingBag className="size-10 stroke-[1.5] text-ember" />
        <h1 className="text-[36px] leading-[1.04] font-extralight tracking-[-0.052em] sm:text-[52px] sm:tracking-[-0.056em]">Your cart is empty</h1>
        <p className="text-muted-foreground">Find the protein, creatine and supplements for your next session.</p>
        <Button asChild size="lg">
          <Link to="/products">Start shopping</Link>
        </Button>
      </div>
    )
  }

  const priceChanges = cart.items.some((i) => i.status === 'price_changed')
  const blocking = cart.items.some((i) => i.status !== 'ok' && i.status !== 'price_changed')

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
    <div className="flex flex-col gap-8">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-[36px] leading-[1.04] font-extralight tracking-[-0.052em] sm:text-[52px] sm:tracking-[-0.056em]">Cart</h1>
        <Button variant="ghost" size="sm" onClick={() => clear().catch((err) => toast.error(errorMessage(err)))}>
          Clear cart
        </Button>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-5">
          {cart.hasIssues && (
            <div className="flex flex-col gap-3 rounded-[10px] border-[1.5px] border-apricot p-4 text-[14px] sm:flex-row sm:items-center">
              <AlertCircle className="size-5 shrink-0 stroke-[1.5] text-ember" />
              <p className="flex-1">
                {blocking
                  ? 'Some items need your attention before you can check out.'
                  : 'Some prices have changed since you added these items.'}
              </p>
              {priceChanges && (
                <Button size="sm" variant="outline" onClick={onAccept} disabled={accepting}>
                  {accepting && <Loader2 className="animate-spin" />}
                  Accept new prices
                </Button>
              )}
            </div>
          )}
          <ul className="divide-y divide-border rounded-[10px] border border-border px-5">
            {cart.items.map((line) => (
              <CartLine key={line.variantId} line={line} />
            ))}
          </ul>
          <Link to="/products" className="accent-link w-fit text-[14px]">
            Continue shopping
          </Link>
        </div>

        <aside className="flex h-fit flex-col gap-4 rounded-[10px] border border-graphite p-6 lg:sticky lg:top-24">
          <h2 className="text-[23px] leading-[1.18] font-light tracking-[-0.037em]">Order summary</h2>
          <dl className="flex flex-col gap-2 text-[14px]">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Items</dt>
              <dd className="tabular-nums">{cart.itemCount}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="tabular-nums">{formatTaka(cart.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Delivery</dt>
              <dd className="text-muted-foreground">Calculated at checkout</dd>
            </div>
          </dl>
          <div className="flex items-baseline justify-between border-t border-border pt-4 text-[16px] font-medium">
            <span>Total</span>
            <span className="tabular-nums">{formatTaka(cart.subtotal)}</span>
          </div>
          <Button size="lg" className="w-full" disabled={cart.hasIssues} onClick={() => navigate('/checkout')}>
            Checkout <ArrowRight />
          </Button>
          {cart.hasIssues && (
            <p className="text-center text-[12px] text-muted-foreground">
              {blocking ? 'Fix the highlighted items to check out.' : 'Accept the new prices to check out.'}
            </p>
          )}
        </aside>
      </div>
    </div>
  )
}
