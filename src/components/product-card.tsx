import { Link } from 'react-router'
import { ArrowUpRight } from 'lucide-react'
import { discountPercent } from '@/lib/format'
import type { ProductCard as Card } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Price } from './price'
import { ProductImage } from './product-image'

/**
 * A borderless card: the photo carries the design. Tags sit on the photo (saving, featured,
 * sold out), a round arrow button turns orange on hover, and the text below stays short.
 */
export function ProductCard({ product }: { product: Card }) {
  const off = discountPercent(product.fromPrice, product.compareAtPrice)
  const label = [product.brand?.name, product.category?.title].filter(Boolean).join(' · ')

  return (
    <Link
      to={`/products/${product.slug}`}
      className="group flex flex-col gap-3 rounded-[20px] focus-visible:ring-3 focus-visible:ring-apricot/60 focus-visible:ring-offset-4 focus-visible:outline-none"
    >
      <div className="relative overflow-hidden rounded-[20px] bg-muted">
        <ProductImage
          src={product.image?.url}
          alt={product.image?.alt || product.title}
          className={cn(
            'aspect-[4/5] [&_img]:transition-transform [&_img]:duration-500 [&_img]:ease-out group-hover:[&_img]:scale-[1.06]',
            !product.inStock && '[&_img]:opacity-60 [&_img]:grayscale',
          )}
        />

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {off !== null && product.inStock && (
            <span className="rounded-full bg-ember px-2.5 py-1 text-[12px] leading-none font-medium text-graphite">−{off}%</span>
          )}
          {product.isFeatured && product.inStock && (
            <span className="rounded-full bg-white px-2.5 py-1 text-[12px] leading-none font-medium text-graphite">Featured</span>
          )}
          {!product.inStock && (
            <span className="rounded-full bg-graphite px-2.5 py-1 text-[12px] leading-none font-medium text-white">Sold out</span>
          )}
        </div>

        <span
          aria-hidden
          className="absolute right-3 bottom-3 flex size-11 items-center justify-center rounded-full bg-white text-graphite transition-colors duration-300 group-hover:bg-ember"
        >
          <ArrowUpRight className="size-5 stroke-[1.5] transition-transform duration-300 group-hover:rotate-45" />
        </span>
      </div>

      <div className="flex flex-col gap-1 px-1">
        {label && <span className="truncate text-[12px] text-muted-foreground">{label}</span>}
        <h3 className="line-clamp-2 min-h-[2.6em] text-[15px] leading-[1.3] font-medium tracking-[-0.02em] text-inkwell decoration-apricot decoration-[1.5px] underline-offset-4 group-hover:underline">
          {product.title}
        </h3>
        <Price price={product.fromPrice} compareAt={product.compareAtPrice} from showSaving={false} className="pt-1" />
      </div>
    </Link>
  )
}
