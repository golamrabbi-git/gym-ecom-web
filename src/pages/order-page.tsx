import { useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ArrowLeft, Banknote, Check, Download, Loader2, MapPin, Phone, Truck } from 'lucide-react'
import { ApiError, showFile } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { ordersApi } from '@/lib/endpoints'
import { displayPhone, errorMessage, formatTaka } from '@/lib/format'
import { formatDate, PAYMENT_LABELS, STATUS_NOTES } from '@/lib/orders'
import type { Order } from '@/lib/types'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ProductImage } from '@/components/product-image'
import { OrderTracker, StatusPill } from '@/components/order-status'
import { NotFoundPage } from './not-found-page'

export function OrderPage() {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <Skeleton className="h-96 rounded-[20px]" />
  if (status !== 'authenticated') return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <OrderDetail />
}

function OrderDetail() {
  const { number = '' } = useParams()
  const { user } = useAuth()
  const placed = (useLocation().state as { placed?: boolean } | null)?.placed ?? false
  const { data, isLoading, error } = useQuery({
    queryKey: ['orders', 'one', number],
    queryFn: async () => (await ordersApi.get(number)).order,
  })

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-40 rounded-[20px]" />
        <Skeleton className="h-96 rounded-[20px]" />
      </div>
    )
  }
  if (error instanceof ApiError && error.status === 404) return <NotFoundPage />
  if (error || !data) return <p className="rounded-[20px] bg-accent p-5 text-[14px]">{errorMessage(error)}</p>

  const order = data
  return (
    <div className="flex flex-col gap-6">
      {placed && order.status === 'pending' && (
        <section className="flex flex-col gap-5 rounded-[20px] bg-muted p-6 duration-500 animate-in fade-in slide-in-from-bottom-2 sm:p-10">
          <span className="flex size-16 items-center justify-center rounded-full bg-ember">
            <Check className="size-8 text-graphite" />
          </span>
          <div className="flex flex-col gap-2">
            <h1 className="text-[36px] leading-[1.04] font-extralight tracking-[-0.052em] sm:text-[52px] sm:tracking-[-0.056em]">
              Thank you{user ? `, ${user.name.split(' ')[0]}` : ''}!
            </h1>
            <p className="max-w-xl text-[16px] text-muted-foreground">
              Your order <span className="font-medium text-graphite tabular-nums">{order.number}</span> is placed. We'll call{' '}
              <span className="text-graphite tabular-nums">{displayPhone(order.address.phone)}</span> to confirm it. You pay{' '}
              <span className="text-graphite tabular-nums">{formatTaka(order.total)}</span> in cash when it arrives.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="lg">
              <Link to="/products">Continue shopping</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/account/orders">My orders</Link>
            </Button>
          </div>
        </section>
      )}

      <div className="flex flex-col gap-3">
        {!placed && (
          <Link to="/account/orders" className="accent-link flex w-fit items-center gap-1.5 text-[14px]">
            <ArrowLeft className="size-4 stroke-[1.5]" /> My orders
          </Link>
        )}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-muted-foreground">Placed on {formatDate(order.createdAt)}</span>
            <h2 className="text-[32px] leading-[1.08] font-light tracking-[-0.042em] tabular-nums">Order {order.number}</h2>
          </div>
          <StatusPill status={order.status} className="px-4 py-1.5 text-[13px]" />
        </div>
      </div>

      <section className="flex flex-col gap-4 rounded-[20px] bg-muted p-5 sm:p-8">
        <p className="text-[15px] text-graphite">{STATUS_NOTES[order.status]}</p>
        <OrderTracker order={order} />
        {order.trackingNumber && (
          <p className="flex items-center gap-2 text-[14px]">
            <Truck className="size-4 stroke-[1.5] text-ember" /> Tracking number{' '}
            <span className="rounded-full bg-white px-3 py-0.5 font-medium tabular-nums">{order.trackingNumber}</span>
          </p>
        )}
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="flex flex-col rounded-[20px] border border-border p-5 sm:p-6">
          <h3 className="pb-2 text-[23px] leading-[1.18] font-light tracking-[-0.037em]">
            Items <span className="text-[14px] tracking-normal text-muted-foreground">({order.itemCount})</span>
          </h3>
          <ul className="divide-y divide-border">
            {order.items.map((item) => (
              <li key={item.variantId} className="flex items-center gap-4 py-4">
                <Link to={`/products/${item.slug}`} className="shrink-0">
                  <ProductImage src={item.image} alt={item.title} className="size-20 rounded-[15px] bg-muted" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Link
                    to={`/products/${item.slug}`}
                    className="line-clamp-2 text-[15px] leading-[1.3] font-medium tracking-[-0.02em] text-inkwell decoration-apricot decoration-[1.5px] underline-offset-4 hover:underline"
                  >
                    {item.title}
                  </Link>
                  <span className="text-[13px] text-muted-foreground">
                    {item.weight} · {item.flavour}
                  </span>
                  <span className="text-[13px] text-muted-foreground tabular-nums">
                    {item.quantity} × {formatTaka(item.unitPrice)}
                  </span>
                </div>
                <span className="shrink-0 text-[16px] font-medium tracking-[-0.022em] tabular-nums">{formatTaka(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
        </section>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
          <div className="flex flex-col gap-4 rounded-[20px] border border-graphite p-6">
            <dl className="flex flex-col gap-2.5 text-[14px]">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd className="tabular-nums">{formatTaka(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Delivery</dt>
                <dd className="tabular-nums">{order.deliveryCharge === 0 ? 'Free' : formatTaka(order.deliveryCharge)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Discount{order.coupon && ` (${order.coupon.code})`}</dt>
                  <dd className="tabular-nums">−{formatTaka(order.discount)}</dd>
                </div>
              )}
              <div className="mt-1 flex items-baseline justify-between border-t border-border pt-3">
                <dt className="text-[16px] font-medium">Total</dt>
                <dd className="text-[28px] leading-none font-light tracking-[-0.04em] tabular-nums">{formatTaka(order.total)}</dd>
              </div>
            </dl>
            <p className="flex items-center gap-2.5 rounded-[15px] bg-muted p-3 text-[13px]">
              <Banknote className="size-4 shrink-0 stroke-[1.5] text-ember" />
              <span>
                Cash on delivery · <span className="font-medium">{PAYMENT_LABELS[order.paymentStatus]}</span>
              </span>
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-[20px] bg-muted p-6">
            <h3 className="flex items-center gap-2 text-[16px] font-medium tracking-[-0.022em]">
              <MapPin className="size-4 stroke-[1.5] text-ember" /> Delivery address
            </h3>
            <address className="flex flex-col gap-0.5 text-[14px] not-italic text-graphite">
              <span className="font-medium">{order.address.name}</span>
              <span>{order.address.street}</span>
              <span>
                {order.address.area}, {order.address.district}
              </span>
              <span className="text-muted-foreground">{order.address.division} division</span>
              <span className="mt-1 flex items-center gap-1.5 tabular-nums">
                <Phone className="size-3.5 stroke-[1.5]" /> {displayPhone(order.address.phone)}
              </span>
            </address>
            {order.address.note && <p className="rounded-[15px] bg-white p-3 text-[13px] text-muted-foreground">“{order.address.note}”</p>}
          </div>

          <InvoiceButton number={order.number} />
          {order.canCancel && <CancelOrder order={order} />}
        </aside>
      </div>
    </div>
  )
}

function CancelOrder({ order }: { order: Order }) {
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)

  const cancel = async () => {
    setBusy(true)
    try {
      const { order: updated } = await ordersApi.cancel(order.number)
      queryClient.setQueryData(['orders', 'one', order.number], updated)
      void queryClient.invalidateQueries({ queryKey: ['orders', 'mine'] })
      toast.success(`Order ${order.number} is cancelled`)
    } catch (err) {
      toast.error(errorMessage(err))
      void queryClient.invalidateQueries({ queryKey: ['orders', 'one', order.number] })
    } finally {
      setBusy(false)
    }
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" className="self-center" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />}
          Cancel order
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel order {order.number}?</AlertDialogTitle>
          <AlertDialogDescription>
            You can cancel until we confirm it. If you still want these items, you'll need to order them again.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep order</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={cancel}>
            Cancel order
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** Saves the order's invoice (PDF). */
function InvoiceButton({ number }: { number: string }) {
  const [busy, setBusy] = useState(false)
  const download = async () => {
    setBusy(true)
    try {
      showFile(await ordersApi.invoice(number), `invoice-${number}.pdf`)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Button variant="outline" onClick={() => void download()} disabled={busy}>
      {busy ? <Loader2 className="animate-spin" /> : <Download />}
      Download invoice
    </Button>
  )
}
