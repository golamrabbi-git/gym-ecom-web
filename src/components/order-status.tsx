import { Check, PackageX, Undo2 } from 'lucide-react'
import { formatDateTime, ORDER_STEPS, STATUS_LABELS, statusTone } from '@/lib/orders'
import type { Order, OrderStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

export function StatusPill({ status, className }: { status: OrderStatus; className?: string }) {
  return (
    <span className={cn('inline-flex w-fit items-center rounded-full px-3 py-1 text-[12px] font-medium', statusTone(status), className)}>
      {STATUS_LABELS[status]}
    </span>
  )
}

/**
 * Where the order is: placed → confirmed → packing → on the way → delivered, with the time each
 * step was reached. A cancelled or returned order shows that instead.
 */
export function OrderTracker({ order }: { order: Order }) {
  const reached = new Map(order.timeline.map((t) => [t.status, t.at]))

  if (order.status === 'cancelled' || order.status === 'returned') {
    const Icon = order.status === 'cancelled' ? PackageX : Undo2
    const at = reached.get(order.status)
    return (
      <div className="flex items-center gap-4 rounded-[15px] bg-white p-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted">
          <Icon className="size-5 stroke-[1.5] text-muted-foreground" />
        </span>
        <span className="flex flex-col">
          <span className="text-[16px] font-medium tracking-[-0.022em] text-inkwell">{STATUS_LABELS[order.status]}</span>
          {at && <span className="text-[13px] text-muted-foreground">{formatDateTime(at)}</span>}
        </span>
      </div>
    )
  }

  const current = ORDER_STEPS.indexOf(order.status)
  return (
    <ol className="grid grid-cols-5 gap-1">
      {ORDER_STEPS.map((step, i) => {
        const done = i <= current
        const at = reached.get(step)
        return (
          <li key={step} className="flex flex-col gap-2">
            <div className="flex items-center gap-1">
              <span
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full text-[12px] font-medium',
                  i === current ? 'bg-ember text-graphite' : done ? 'bg-graphite text-white' : 'bg-white text-muted-foreground',
                )}
              >
                {done && i < current ? <Check className="size-3.5" /> : i + 1}
              </span>
              {i < ORDER_STEPS.length - 1 && <span className={cn('h-px flex-1', i < current ? 'bg-graphite' : 'bg-border')} aria-hidden />}
            </div>
            <span className={cn('text-[12px] leading-tight sm:text-[13px]', done ? 'text-graphite' : 'text-muted-foreground')}>
              {STATUS_LABELS[step]}
            </span>
            {at && <span className="hidden text-[11px] text-muted-foreground sm:block">{formatDateTime(at)}</span>}
          </li>
        )
      })}
    </ol>
  )
}
