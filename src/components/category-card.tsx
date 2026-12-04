import { Link } from 'react-router'
import { ArrowUpRight } from 'lucide-react'
import type { CategorySummary } from '@/lib/types'
import { cn } from '@/lib/utils'

const productCount = (n: number) => (n === 0 ? 'Coming soon' : `${n} ${n === 1 ? 'product' : 'products'}`)

/** Up to three photos: the category's own image (if it has one) first, then its products'. */
const photosOf = (c: CategorySummary) => [...new Set([c.image, ...c.coverImages].filter((u): u is string => !!u))].slice(0, 3)

// Where each photo sits in the fan, and where it moves on hover. Index 0 is the front photo.
const FAN = [
  'right-[16%] bottom-[4%] z-30 w-[50%] -rotate-2 group-hover:-translate-y-[6%] group-hover:rotate-0',
  'right-[46%] bottom-0 z-20 w-[42%] -rotate-[10deg] group-hover:-translate-x-[8%] group-hover:-rotate-[14deg]',
  'right-0 bottom-[12%] z-10 w-[42%] rotate-[9deg] group-hover:translate-x-[6%] group-hover:rotate-[14deg]',
]

/**
 * A category tile: soft grey panel with a thin title and product count, and the category's
 * product photos fanned out in the corner. On hover the panel warms and the photos spread.
 */
export function CategoryCard({ category, className }: { category: CategorySummary; className?: string }) {
  const photos = photosOf(category)
  return (
    <Link
      to={`/categories/${category.slug}`}
      className={cn(
        'group relative flex aspect-[5/4] flex-col overflow-hidden rounded-[20px] bg-muted p-5 transition-colors duration-300 hover:bg-accent focus-visible:ring-3 focus-visible:ring-apricot/60 focus-visible:outline-none sm:p-6',
        className,
      )}
    >
      <div className="relative z-40 flex flex-col gap-1.5">
        <span className="text-[23px] leading-[1.1] font-light tracking-[-0.037em] text-inkwell sm:text-[32px] sm:leading-[1.05] sm:tracking-[-0.042em]">
          {category.title}
        </span>
        <span className="text-[13px] text-muted-foreground">{productCount(category.productCount)}</span>
      </div>

      {photos.length > 0 && (
        <div aria-hidden className="absolute -right-[4%] -bottom-[10%] h-[72%] w-[72%]">
          {photos.map((url, i) => (
            <img
              key={url}
              src={url}
              alt=""
              loading="lazy"
              className={cn(
                'absolute aspect-square rounded-[15px] border-4 border-white object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
                FAN[i],
              )}
            />
          ))}
        </div>
      )}

      <span
        aria-hidden
        className="absolute bottom-5 left-5 z-40 flex size-10 items-center justify-center rounded-full bg-white text-graphite transition-colors duration-300 group-hover:bg-ember sm:bottom-6 sm:left-6"
      >
        <ArrowUpRight className="size-5 stroke-[1.5] transition-transform duration-300 group-hover:rotate-45" />
      </span>
    </Link>
  )
}

/** A compact row-style card, for a category page's subcategories. */
export function SubcategoryCard({ category }: { category: CategorySummary }) {
  const photo = photosOf(category)[0]
  return (
    <Link
      to={`/categories/${category.slug}`}
      className="group flex items-center gap-3 rounded-[15px] bg-muted p-2.5 pr-4 transition-colors duration-300 hover:bg-accent focus-visible:ring-3 focus-visible:ring-apricot/60 focus-visible:outline-none"
    >
      <span className="size-14 shrink-0 overflow-hidden rounded-[12px] bg-white">
        {photo && (
          <img src={photo} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-110" />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[15px] font-medium tracking-[-0.02em] text-inkwell">{category.title}</span>
        <span className="text-[12px] text-muted-foreground">{productCount(category.productCount)}</span>
      </span>
      <ArrowUpRight className="size-4 shrink-0 stroke-[1.5] text-muted-foreground transition-all duration-300 group-hover:rotate-45 group-hover:text-ember" />
    </Link>
  )
}
