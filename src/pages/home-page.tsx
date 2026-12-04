import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, BadgeCheck, Smartphone, Truck } from 'lucide-react'
import { catalogApi } from '@/lib/endpoints'
import type { ProductCard as Card } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { BrandCard } from '@/components/brand-card'
import { CategoryCard } from '@/components/category-card'
import { ProductCard } from '@/components/product-card'
import { ProductImage } from '@/components/product-image'

// design.md: whisper-weight display type with tight negative tracking, white space,
// orange for actions and one promotional surface, 80px between sections.

const GRID = 'grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 md:grid-cols-3 xl:grid-cols-4'

function SectionHead({ title, moreTo, moreLabel = 'View all' }: { title: string; moreTo?: string; moreLabel?: string }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <h2 className="text-[32px] leading-[1.08] font-light tracking-[-0.042em] sm:text-[48px] sm:leading-[1.04] sm:tracking-[-0.052em]">
        {title}
      </h2>
      {moreTo && (
        <Link to={moreTo} className="accent-link flex shrink-0 items-center gap-1 pb-1 text-[14px]">
          {moreLabel} <ArrowRight className="size-4 stroke-[1.5]" />
        </Link>
      )}
    </div>
  )
}

function ProductRow({ title, products, isPending, moreTo }: { title: string; products?: Card[]; isPending: boolean; moreTo: string }) {
  if (!isPending && !products?.length) return null
  return (
    <section className="flex flex-col gap-8">
      <SectionHead title={title} moreTo={moreTo} />
      <div className={GRID}>
        {isPending
          ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="aspect-[4/5] rounded-[20px]" />)
          : products!.slice(0, 8).map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  )
}

function Hero({ lead, productCount, brandCount }: { lead?: Card; productCount?: number; brandCount?: number }) {
  return (
    <section className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div className="flex flex-col justify-between gap-10 py-6 lg:py-10">
        <h1 className="text-[64px] leading-[0.9] font-extralight tracking-[-0.07em] sm:text-[104px] xl:text-[152px] xl:tracking-[-0.091em]">
          Fuel every rep.
        </h1>
        <div className="flex flex-col gap-6">
          <p className="max-w-md text-[16px] leading-[1.55] tracking-[-0.022em] text-graphite">
            Protein, creatine and the supplements behind your training, from brands you trust, delivered across Bangladesh.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/products">Shop all products</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/brands">Browse brands</Link>
            </Button>
          </div>
        </div>
      </div>
      {lead?.image && (
        <Link to={`/products/${lead.slug}`} className="group relative block overflow-hidden rounded-[15px]">
          <ProductImage
            src={lead.image.url}
            alt={lead.image.alt || lead.title}
            className="aspect-[4/5] h-full [&_img]:transition-transform [&_img]:duration-700 group-hover:[&_img]:scale-[1.03]"
          />
          {productCount !== undefined && (
            <div className="absolute top-5 right-5 flex flex-col items-end text-right">
              <span className="text-[52px] leading-none font-extralight tracking-[-0.056em] text-graphite">{productCount}</span>
              <span className="text-[12px] text-muted-foreground">products{brandCount ? ` from ${brandCount} brands` : ''}</span>
            </div>
          )}
          <div className="absolute inset-x-5 bottom-5 flex items-center justify-between gap-3">
            <span className="line-clamp-1 text-[14px] text-graphite">{lead.title}</span>
            <span className="shrink-0 rounded-full bg-white px-5 py-2.5 text-[14px] font-medium text-graphite">Shop now</span>
          </div>
        </Link>
      )}
    </section>
  )
}

const TRUST = [
  { icon: BadgeCheck, label: 'Genuine brands only' },
  { icon: Truck, label: 'Delivery across Bangladesh' },
  { icon: Smartphone, label: 'Check out with your phone number' },
]

function TrustRow() {
  return (
    <ul className="flex flex-wrap gap-x-10 gap-y-4 border-y border-border py-6">
      {TRUST.map(({ icon: Icon, label }) => (
        <li key={label} className="flex items-center gap-2.5 text-[14px] text-graphite">
          <Icon className="size-5 stroke-[1.5]" /> {label}
        </li>
      ))}
    </ul>
  )
}

export function HomePage() {
  const featured = useQuery({ queryKey: ['products', 'featured'], queryFn: () => catalogApi.products({ featured: true, limit: 8 }) })
  const newest = useQuery({ queryKey: ['products', 'newest'], queryFn: () => catalogApi.products({ sort: 'newest', limit: 8 }) })
  const categories = useQuery({ queryKey: ['categories', 'tree'], queryFn: catalogApi.categoryTree, staleTime: 5 * 60_000 })
  const brands = useQuery({ queryKey: ['brands'], queryFn: catalogApi.brands, staleTime: 5 * 60_000 })

  const lead = featured.data?.data.find((p) => p.image) ?? newest.data?.data.find((p) => p.image)
  const topCategories = categories.data?.categories ?? []

  return (
    <div className="flex flex-col gap-20">
      <div className="flex flex-col gap-8">
        <Hero lead={lead} productCount={newest.data?.total} brandCount={brands.data?.brands.length} />
        <TrustRow />
      </div>

      {topCategories.length > 0 && (
        <section className="flex flex-col gap-8">
          <SectionHead title="Shop by category" />
          <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {topCategories.map((c) => (
              <CategoryCard key={c.id} category={c} />
            ))}
          </div>
        </section>
      )}

      <ProductRow title="Featured" products={featured.data?.data} isPending={featured.isPending} moreTo="/products" />

      <section className="flex flex-col items-start gap-6 rounded-[10px] bg-tangerine p-8 sm:p-12 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-4">
          <p className="text-[14px] text-graphite">New here?</p>
          <p className="max-w-xl text-[32px] leading-[1.08] font-light tracking-[-0.042em] text-graphite sm:text-[52px] sm:leading-none sm:tracking-[-0.056em]">
            Your cart is saved to your phone number.
          </p>
          <p className="max-w-md text-[16px] text-graphite">Add to cart without an account. At checkout, enter your phone and we'll set you up.</p>
        </div>
        <Button asChild size="lg" variant="secondary">
          <Link to="/products">Start shopping</Link>
        </Button>
      </section>

      <ProductRow title="New arrivals" products={newest.data?.data} isPending={newest.isPending} moreTo="/products?sort=newest" />

      {!!brands.data?.brands.length && (
        <section className="flex flex-col gap-8">
          <SectionHead title="Top brands" moreTo="/brands" moreLabel="All brands" />
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {/* The brands with the most products first. */}
            {[...brands.data.brands]
              .sort((a, b) => b.productCount - a.productCount)
              .slice(0, 4)
              .map((b) => (
                <BrandCard key={b.id} brand={b} />
              ))}
          </div>
        </section>
      )}
    </div>
  )
}
