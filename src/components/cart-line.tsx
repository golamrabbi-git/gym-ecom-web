import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { AlertCircle, Loader2, Trash2 } from 'lucide-react'
import { useCart } from '@/lib/cart-context'
import { discountPercent, errorMessage, formatTaka } from '@/lib/format'
import { MAX_QUANTITY_PER_LINE } from '@/lib/guest-cart'
import type { CartLine as Line } from '@/lib/types'
import { cn } from '@/lib/utils'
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

/** One cart item as a soft card: photo, name and options, price, quantity and remove. */
export function CartLine({ line }: { line: Line }) {
  const { setQuantity, remove } = useCart()
  const [busy, setBusy] = useState(false)
  const notice = lineNotice(line)
  const buyable = line.status !== 'unavailable' && line.status !== 'out_of_stock'
  const title = line.title ?? 'Unavailable item'
  const link = line.slug && line.status !== 'unavailable' ? `/products/${line.slug}` : null
  const off = discountPercent(line.unitPrice, line.compareAtPrice)
  const problem = line.status !== 'ok' && line.status !== 'price_changed'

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

  const photo = (
    <ProductImage src={line.image} alt={title} className={cn('size-24 rounded-[15px] bg-white sm:size-28', !buyable && 'grayscale')} />
  )

  return (
    <li
      className={cn(
        'relative flex gap-4 rounded-[20px] bg-muted p-3 transition-opacity sm:gap-5 sm:p-4',
        problem && 'ring-[1.5px] ring-destructive/40',
        busy && 'opacity-60',
      )}
    >
      <span className="relative shrink-0">
        {link ? (
          <Link to={link} tabIndex={-1} aria-hidden>
            {photo}
          </Link>
        ) : (
          photo
        )}
        {!!off && (
          <span className="absolute top-1.5 left-1.5 rounded-full bg-ember px-2 py-0.5 text-[11px] font-medium text-graphite">−{off}%</span>
        )}
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-2 py-0.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1.5">
            {link ? (
              <Link
                to={link}
                className="line-clamp-2 text-[15px] leading-[1.3] font-medium tracking-[-0.02em] text-inkwell decoration-apricot decoration-[1.5px] underline-offset-4 hover:underline"
              >
                {title}
              </Link>
            ) : (
              <span className="line-clamp-2 text-[15px] text-muted-foreground">{title}</span>
            )}
            {(line.weight || line.flavour) && (
              <span className="flex flex-wrap gap-1.5">
                {[line.weight, line.flavour].filter(Boolean).map((o) => (
                  <span key={o} className="rounded-full bg-white px-2.5 py-0.5 text-[12px] text-graphite">
                    {o}
                  </span>
                ))}
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => remove(line.variantId))}
            aria-label={`Remove ${title}`}
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-white hover:text-destructive disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4 stroke-[1.5]" />}
          </button>
        </div>

        {notice && (
          <p className={cn('flex items-start gap-1.5 text-[13px]', line.status === 'price_changed' ? 'text-graphite' : 'text-destructive')}>
            <AlertCircle className={cn('mt-0.5 size-4 shrink-0 stroke-[1.5]', line.status === 'price_changed' && 'text-ember')} />
            {notice}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3">
          <QuantityStepper
            size="sm"
            value={line.quantity}
            max={MAX_QUANTITY_PER_LINE}
            canRaise={buyable}
            disabled={busy}
            onChange={(q) => run(() => setQuantity(line.variantId, q))}
          />
          <div className="flex flex-col items-end leading-tight">
            <span className="text-[16px] font-medium tracking-[-0.022em] tabular-nums">{line.lineTotal ? formatTaka(line.lineTotal) : '—'}</span>
            <span className="text-[12px] text-muted-foreground tabular-nums">
              {line.quantity > 1 && `${formatTaka(line.unitPrice)} each`}
              {!!off && line.compareAtPrice && <span className={cn('line-through', line.quantity > 1 && 'ml-1.5')}>{formatTaka(line.compareAtPrice * line.quantity)}</span>}
            </span>
          </div>
        </div>
      </div>
    </li>
  )
}
