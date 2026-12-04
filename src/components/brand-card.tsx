import { Link } from 'react-router'
import { ArrowUpRight } from 'lucide-react'
import type { Brand } from '@/lib/types'
import { cn } from '@/lib/utils'

// Photo layouts by how many product photos the brand has: one big, or one big plus small ones.
const LAYOUT: Record<number, string[]> = {
  1: ['col-span-3 row-span-2'],
  2: ['col-span-2 row-span-2', 'row-span-2'],
  3: ['col-span-2 row-span-2', '', ''],
}

/**
 * A brand tile: a mosaic of the brand's product photos on a soft panel, then its logo (or
 * initial), name and product count. On hover the panel warms and the photos zoom.
 */
const productCount = (n: number) => (n === 0 ? 'Coming soon' : `${n} ${n === 1 ? 'product' : 'products'}`)

/**
 * The brand on its own: its logo (or initial) on white, then the name and product count.
 * No product photos. Used on the brands page.
 */
export function BrandLogoCard({ brand, className }: { brand: Brand; className?: string }) {
  return (
    <Link
      to={`/brands/${brand.slug}`}
      className={cn(
        'group flex flex-col gap-2 rounded-[20px] bg-muted p-2 transition-colors duration-300 hover:bg-accent focus-visible:ring-3 focus-visible:ring-apricot/60 focus-visible:outline-none',
        className,
      )}
    >
      <span className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[14px] bg-white p-8">
        {brand.logo ? (
          <img
            src={brand.logo}
            alt={brand.name}
            loading="lazy"
            className="max-h-full max-w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.06]"
          />
        ) : (
          <span
            aria-hidden
            className="text-[72px] leading-none font-extralight tracking-[-0.06em] text-graphite transition-colors duration-300 group-hover:text-ember"
          >
            {brand.name[0]}
          </span>
        )}
      </span>
      <span className="flex items-center gap-3 px-2 pt-1 pb-2">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[16px] font-medium tracking-[-0.022em] text-inkwell">{brand.name}</span>
          <span className="text-[12px] text-muted-foreground">{productCount(brand.productCount)}</span>
        </span>
        <span
          aria-hidden
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-graphite transition-colors duration-300 group-hover:bg-ember"
        >
          <ArrowUpRight className="size-4 stroke-[1.5] transition-transform duration-300 group-hover:rotate-45" />
        </span>
      </span>
    </Link>
  )
}

export function BrandCard({ brand, className }: { brand: Brand; className?: string }) {
  const photos = brand.coverImages.slice(0, 3)
  const count = brand.productCount
  return (
    <Link
      to={`/brands/${brand.slug}`}
      className={cn(
        'group flex flex-col gap-2 rounded-[20px] bg-muted p-2 transition-colors duration-300 hover:bg-accent focus-visible:ring-3 focus-visible:ring-apricot/60 focus-visible:outline-none',
        className,
      )}
    >
      <div aria-hidden className="grid aspect-[3/2] grid-cols-3 grid-rows-2 gap-1.5">
        {photos.length > 0 ? (
          photos.map((url, i) => (
            <span key={url} className={cn('overflow-hidden rounded-[14px] bg-white', LAYOUT[photos.length][i])}>
              <img
                src={url}
                alt=""
                loading="lazy"
                className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
              />
            </span>
          ))
        ) : (
          <span className="col-span-3 row-span-2 flex items-center justify-center rounded-[14px] bg-white text-[64px] leading-none font-extralight tracking-[-0.06em] text-graphite">
            {brand.name[0]}
          </span>
        )}
      </div>

      <div className="flex items-center gap-3 px-2 pt-1 pb-2">
        <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-white">
          {brand.logo ? (
            <img src={brand.logo} alt="" className="size-full object-contain p-1.5" />
          ) : (
            <span className="text-[16px] font-medium text-graphite">{brand.name[0]}</span>
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[16px] font-medium tracking-[-0.022em] text-inkwell">{brand.name}</span>
          <span className="text-[12px] text-muted-foreground">{productCount(count)}</span>
        </span>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-graphite transition-colors duration-300 group-hover:bg-ember">
          <ArrowUpRight className="size-4 stroke-[1.5] transition-transform duration-300 group-hover:rotate-45" />
        </span>
      </div>
    </Link>
  )
}
