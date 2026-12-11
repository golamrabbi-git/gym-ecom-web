import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Props {
  page: number
  totalPages: number
  total: number
  onPageChange: (page: number) => void
  /** What is being counted, singular. */
  noun?: string
}

export function Pagination({ page, totalPages, total, onPageChange, noun = 'product' }: Props) {
  return (
    <div className="flex items-center justify-between gap-2 pt-4">
      <span className="text-[13px] text-muted-foreground">
        {total} {total === 1 ? noun : `${noun}s`}
      </span>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon-sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="Previous page">
          <ChevronLeft />
        </Button>
        <span className="px-1 text-[13px] tabular-nums">
          {totalPages === 0 ? 0 : page} of {totalPages}
        </span>
        <Button variant="outline" size="icon-sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} aria-label="Next page">
          <ChevronRight />
        </Button>
      </div>
    </div>
  )
}
