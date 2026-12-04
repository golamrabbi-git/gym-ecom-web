import { Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  value: number
  onChange: (value: number) => void
  min?: number
  max: number
  /** Block raising (e.g. the item can't be bought), while still allowing lowering. */
  canRaise?: boolean
  disabled?: boolean
  size?: 'sm' | 'default'
  label?: string
}

/** A pill with − and + either side of the number. */
export function QuantityStepper({ value, onChange, min = 1, max, canRaise = true, disabled, size = 'default', label = 'Quantity' }: Props) {
  const step = cn(
    'flex items-center justify-center rounded-full transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-30',
    size === 'sm' ? 'size-8' : 'size-11',
  )
  return (
    <div className={cn('inline-flex items-center rounded-full border border-graphite', disabled && 'opacity-50')} role="group" aria-label={label}>
      <button type="button" className={step} disabled={disabled || value <= min} onClick={() => onChange(value - 1)} aria-label="Decrease quantity">
        <Minus className="size-4 stroke-[1.5]" />
      </button>
      <span className={cn('text-center tabular-nums', size === 'sm' ? 'w-6 text-[13px]' : 'w-8 text-[15px]')} aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={step}
        disabled={disabled || !canRaise || value >= max}
        onClick={() => onChange(value + 1)}
        aria-label="Increase quantity"
      >
        <Plus className="size-4 stroke-[1.5]" />
      </button>
    </div>
  )
}
