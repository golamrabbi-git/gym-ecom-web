import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { AlertCircle, Trash2 } from 'lucide-react'
import { useCart } from '@/lib/cart-context'
import { errorMessage, formatTaka } from '@/lib/format'
import { MAX_QUANTITY_PER_LINE } from '@/lib/guest-cart'
import type { CartLine as Line } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ProductImage } from './product-image'
import { QuantityStepper } from './quantity-stepper'

/** What a flagged line means for the customer. Stock counts are never shown. */
const lineNotice = (line: Line): string | null => {
  switch (line.status) {
    case 'price_changed':
      return `Price changed from ${formatTaka(line.previousPrice ?? line.unitPrice)} to ${formatTaka(line.unitPrice)}.`
    case 'insufficient_stock':
      return 'Not enough stock for this quantity. Please lower it.'
    case 'out_of_stock':
      return 'Out of stock. Remove it to check out.'
    case 'unavailable':
      return 'No longer available. Remove it to check out.'
    default:
      return null
  }
}

export function CartLine({ line, readOnly = false }: { line: Line; readOnly?: boolean }) {
  const { setQuantity, remove } = useCart()
  const [busy, setBusy] = useState(false)
  const notice = lineNotice(line)
  const buyable = line.status !== 'unavailable' && line.status !== 'out_of_stock'
  const title = line.title ?? 'Unavailable item'

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    try {
      await action()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className={cn('flex gap-4 py-5', busy && 'opacity-60')}>
      <ProductImage src={line.image} alt={title} className={cn('size-20 shrink-0 rounded-[15px] sm:size-24', !buyable && 'grayscale')} />
      <div className="flex min-w-0 flex-1 flex-col gap-1 text-[14px] leading-[1.4]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col">
            {line.slug && line.status !== 'unavailable' ? (
              <Link to={`/products/${line.slug}`} className="line-clamp-2 font-medium text-inkwell decoration-apricot decoration-[1.5px] underline-offset-4 hover:underline">
                {title}
              </Link>
            ) : (
              <span className="line-clamp-2 text-muted-foreground">{title}</span>
            )}
            {(line.weight || line.flavour) && (
              <span className="text-[13px] text-muted-foreground">{[line.weight, line.flavour].filter(Boolean).join(' · ')}</span>
            )}
          </div>
          <span className="shrink-0 font-medium tabular-nums">{line.lineTotal ? formatTaka(line.lineTotal) : '—'}</span>
        </div>

        <div className="text-[13px] text-muted-foreground tabular-nums">
          {formatTaka(line.unitPrice)}
          {line.compareAtPrice && line.compareAtPrice > line.unitPrice && (
            <span className="ml-2 line-through">{formatTaka(line.compareAtPrice)}</span>
          )}
          {readOnly && <span> × {line.quantity}</span>}
        </div>

        {notice && (
          <p className={cn('flex items-start gap-1.5 text-[13px]', line.status === 'price_changed' ? 'text-graphite' : 'text-destructive')}>
            <AlertCircle className={cn('mt-0.5 size-4 shrink-0 stroke-[1.5]', line.status === 'price_changed' && 'text-ember')} />
            {notice}
          </p>
        )}

        {!readOnly && (
          <div className="mt-1 flex items-center justify-between gap-2">
            <QuantityStepper
              size="sm"
              value={line.quantity}
              max={MAX_QUANTITY_PER_LINE}
              canRaise={buyable}
              disabled={busy}
              onChange={(q) => run(() => setQuantity(line.variantId, q))}
            />
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => run(() => remove(line.variantId))}>
              <Trash2 className="stroke-[1.5]" /> Remove
            </Button>
          </div>
        )}
      </div>
    </li>
  )
}
