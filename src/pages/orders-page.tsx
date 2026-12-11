import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ArrowLeft, ArrowUpRight, Package } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { ordersApi } from '@/lib/endpoints'
import { errorMessage, formatTaka } from '@/lib/format'
import { formatDate, PAYMENT_LABELS } from '@/lib/orders'
import type { Order } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Pagination } from '@/components/pagination'
import { ProductImage } from '@/components/product-image'
import { StatusPill } from '@/components/order-status'

const PAGE_SIZE = 10

export function OrdersPage() {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <Skeleton className="h-96 rounded-[20px]" />
  if (status !== 'authenticated') return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Orders />
}

function Orders() {
  const [page, setPage] = useState(1)
  const { data, isLoading, error } = useQuery({
    queryKey: ['orders', 'mine', page],
    queryFn: () => ordersApi.list(page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  })

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <Link to="/account" className="accent-link flex w-fit items-center gap-1.5 text-[14px]">
          <ArrowLeft className="size-4 stroke-[1.5]" /> My account
        </Link>
        <h1 className="text-[36px] leading-[1.04] font-extralight tracking-[-0.052em] sm:text-[52px] sm:tracking-[-0.056em]">My orders</h1>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-32 rounded-[20px]" />
          <Skeleton className="h-32 rounded-[20px]" />
        </div>
      ) : error ? (
        <p className="rounded-[20px] bg-accent p-5 text-[14px]">{errorMessage(error)}</p>
      ) : !data?.data.length ? (
        <div className="flex flex-col items-start gap-5 rounded-[20px] bg-muted p-8 sm:p-12">
          <span className="flex size-16 items-center justify-center rounded-full bg-white">
            <Package className="size-7 stroke-[1.5] text-ember" />
          </span>
          <h2 className="text-[32px] leading-[1.08] font-light tracking-[-0.042em]">No orders yet</h2>
          <p className="text-[16px] text-muted-foreground">When you place an order, you can follow it here.</p>
          <Button asChild size="lg">
            <Link to="/products">Start shopping</Link>
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <ul className="flex flex-col gap-3">
            {data.data.map((order) => (
              <OrderRow key={order.number} order={order} />
            ))}
          </ul>
          {data.totalPages > 1 && (
            <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onPageChange={setPage} noun="order" />
          )}
        </div>
      )}
    </div>
  )
}

function OrderRow({ order }: { order: Order }) {
  const shown = order.items.slice(0, 4)
  const more = order.items.length - shown.length
  return (
    <li>
      <Link
        to={`/account/orders/${order.number}`}
        className="group flex flex-col gap-4 rounded-[20px] bg-muted p-4 transition-colors duration-300 hover:bg-accent sm:flex-row sm:items-center sm:gap-6 sm:p-5"
      >
        <div className="flex shrink-0 -space-x-3">
          {shown.map((item) => (
            <ProductImage key={item.variantId} src={item.image} alt={item.title} className="size-16 rounded-[15px] border-2 border-muted bg-white group-hover:border-accent" />
          ))}
          {more > 0 && (
            <span className="flex size-16 items-center justify-center rounded-[15px] border-2 border-muted bg-white text-[13px] font-medium text-graphite group-hover:border-accent">
              +{more}
            </span>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[16px] font-medium tracking-[-0.022em] text-inkwell tabular-nums">{order.number}</span>
            <StatusPill status={order.status} />
          </div>
          <span className="text-[13px] text-muted-foreground">
            {formatDate(order.createdAt)} · {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'} · {PAYMENT_LABELS[order.paymentStatus]}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <span className="text-[20px] font-light tracking-[-0.03em] tabular-nums">{formatTaka(order.total)}</span>
          <span className="flex size-10 items-center justify-center rounded-full bg-white transition-colors duration-300 group-hover:bg-ember">
            <ArrowUpRight className="size-4 stroke-[1.5] transition-transform duration-300 group-hover:rotate-45" />
          </span>
        </div>
      </Link>
    </li>
  )
}
