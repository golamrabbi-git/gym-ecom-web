import { Dumbbell } from 'lucide-react'
import { cn } from '@/lib/utils'

/** A product photo, or a quiet placeholder when the product has none yet. */
export function ProductImage({ src, alt, className }: { src: string | null | undefined; alt: string; className?: string }) {
  return (
    <div className={cn('flex items-center justify-center overflow-hidden bg-muted', className)}>
      {src ? (
        <img src={src} alt={alt} loading="lazy" className="size-full object-cover" />
      ) : (
        <Dumbbell className="size-1/4 max-h-12 max-w-12 stroke-[1.5] text-muted-foreground/40" aria-label={alt} />
      )}
    </div>
  )
}
