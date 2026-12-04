import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface Props {
  title: string
  description?: string | null
  productCount: number
  /** Up to three product photos, shown as a small stack on the right. */
  photos: string[]
  /** A brand logo, shown in a circle before the title. */
  logo?: string | null
  /** Above the title, e.g. a breadcrumb. */
  eyebrow?: ReactNode
}

// The stacked photos on the right: front, then two tucked behind it.
const STACK = [
  'z-30 size-36 rotate-[-3deg] lg:size-44',
  'z-20 -ml-16 size-28 translate-y-6 rotate-[8deg] lg:size-36',
  'z-10 -ml-14 size-24 -translate-y-4 rotate-[-10deg] lg:size-28',
]

/** The panel at the top of a category or brand page. */
export function CollectionHeader({ title, description, productCount, photos: allPhotos, logo, eyebrow }: Props) {
  const photos = [...new Set(allPhotos)].slice(0, 3)
  return (
    <section className="relative flex flex-col gap-8 overflow-hidden rounded-[20px] bg-muted p-6 sm:p-10 md:flex-row md:items-center md:justify-between">
      <div className="flex max-w-2xl flex-col gap-4">
        {eyebrow}
        <div className="flex items-center gap-4">
          {logo && (
            <span className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-white">
              <img src={logo} alt="" className="size-full object-contain p-2" />
            </span>
          )}
          <h1 className="text-[40px] leading-[1] font-extralight tracking-[-0.056em] sm:text-[64px] sm:tracking-[-0.07em]">{title}</h1>
        </div>
        {description && <p className="text-[16px] leading-[1.55] tracking-[-0.022em] text-graphite/80">{description}</p>}
        <span className="w-fit rounded-full bg-white px-3.5 py-1.5 text-[13px] font-medium text-graphite">
          {productCount === 0 ? 'Coming soon' : `${productCount} ${productCount === 1 ? 'product' : 'products'}`}
        </span>
      </div>

      {photos.length > 0 && (
        <div aria-hidden className="hidden shrink-0 items-center pr-6 md:flex">
          {photos.map((url, i) => (
            <img
              key={url}
              src={url}
              alt=""
              className={cn('relative rounded-[15px] border-4 border-white object-cover', STACK[i])}
            />
          ))}
        </div>
      )}
    </section>
  )
}
