import { discountPercent, formatTaka } from '@/lib/format'
import { cn } from '@/lib/utils'

interface Props {
  price: number
  compareAt?: number | null
  /** Prefix "From" (lists show the lowest variant price). */
  from?: boolean
  size?: 'sm' | 'lg'
  /** Show the saving as an orange tag. Cards turn it off: they show it on the photo. */
  showSaving?: boolean
  className?: string
}

/** Price, the struck-through "was" price, and the saving as an orange tag. */
export function Price({ price, compareAt = null, from, size = 'sm', showSaving = true, className }: Props) {
  const off = discountPercent(price, compareAt)
  return (
    <div className={cn('flex flex-wrap items-baseline gap-x-2 gap-y-1 tabular-nums', className)}>
      <span
        className={cn(
          'text-graphite',
          size === 'lg' ? 'text-[32px] leading-[1.08] font-light tracking-[-0.042em]' : 'text-[16px] font-medium tracking-[-0.022em]',
        )}
      >
        {from && <span className="mr-1 text-[12px] font-normal text-muted-foreground">From</span>}
        {formatTaka(price)}
      </span>
      {off !== null && (
        <>
          <span className={cn('text-muted-foreground line-through', size === 'lg' ? 'text-[16px]' : 'text-[13px]')}>
            {formatTaka(compareAt!)}
          </span>
          {showSaving && (
            <span className="self-center rounded-[30px] bg-ember px-2 py-0.5 text-[11px] font-medium text-graphite">−{off}%</span>
          )}
        </>
      )}
    </div>
  )
}
