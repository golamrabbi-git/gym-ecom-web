import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ArrowLeft, ArrowRight, BadgeCheck, Check, ChevronRight, Loader2, ShoppingBag, Smartphone, Truck, Zap } from 'lucide-react'
import { ApiError } from '@/lib/api'
import { useCart } from '@/lib/cart-context'
import { catalogApi } from '@/lib/endpoints'
import { discountPercent, errorMessage } from '@/lib/format'
import { MAX_QUANTITY_PER_LINE } from '@/lib/guest-cart'
import type { Product, ProductVariant } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Price } from '@/components/price'
import { ProductCard } from '@/components/product-card'
import { ProductImage } from '@/components/product-image'
import { QuantityStepper } from '@/components/quantity-stepper'
import { NotFoundPage } from './not-found-page'

export function ProductPage() {
  const { slug = '' } = useParams()
  const { data, isPending, isError, error } = useQuery({ queryKey: ['product', slug], queryFn: () => catalogApi.product(slug) })

  if (isPending) {
    return (
      <div className="grid gap-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14">
        <Skeleton className="aspect-square rounded-[20px]" />
        <div className="flex flex-col gap-4">
          <Skeleton className="h-5 w-32 rounded-full" />
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-28 w-full rounded-[20px]" />
          <Skeleton className="h-40 w-full rounded-[20px]" />
        </div>
      </div>
    )
  }
  if (isError) {
    if (error instanceof ApiError && error.status === 404) return <NotFoundPage what="product" />
    return <p className="py-16 text-center text-destructive">{errorMessage(error)}</p>
  }
  // Keyed by product: a fresh selection when moving between products.
  return <ProductDetail key={data.product.id} product={data.product} />
}

/** The big photo with arrows and a counter, and thumbnails under it. Tags sit on the photo. */
function Gallery({ product, tags }: { product: Product; tags: ReactNode }) {
  const [index, setIndex] = useState(0)
  const images = product.images
  const current = images[index]
  const many = images.length > 1
  const step = (by: number) => setIndex((i) => (i + by + images.length) % images.length)

  return (
    <div className="flex flex-col gap-3">
      <div className="group relative overflow-hidden rounded-[20px] bg-muted">
        <ProductImage key={current?.url} src={current?.url} alt={current?.alt || product.title} className="aspect-square animate-in duration-300 fade-in" />
        <div className="absolute top-4 left-4 flex flex-wrap gap-2">{tags}</div>
        {many && (
          <>
            <span className="absolute top-4 right-4 rounded-full bg-white/90 px-3 py-1 text-[12px] font-medium text-graphite tabular-nums">
              {index + 1} / {images.length}
            </span>
            <div className="absolute inset-x-4 bottom-4 flex justify-between opacity-100 transition-opacity duration-300 md:opacity-0 md:group-hover:opacity-100">
              {[
                { by: -1, label: 'Previous image', Icon: ArrowLeft },
                { by: 1, label: 'Next image', Icon: ArrowRight },
              ].map(({ by, label, Icon }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => step(by)}
                  aria-label={label}
                  className="flex size-11 items-center justify-center rounded-full bg-white text-graphite transition-colors hover:bg-ember focus-visible:opacity-100"
                >
                  <Icon className="size-5 stroke-[1.5]" />
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      {many && (
        <div className="grid grid-cols-5 gap-3">
          {images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === index}
              className={cn(
                'overflow-hidden rounded-[14px] bg-muted ring-offset-2 transition-all',
                i === index ? 'ring-2 ring-ember' : 'opacity-70 hover:opacity-100',
              )}
            >
              <img src={img.url} alt="" className="aspect-square w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function OptionButton({ selected, muted, onClick, children }: { selected: boolean; muted?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'min-w-16 rounded-[30px] border px-4 py-2.5 text-[14px] leading-none tracking-[-0.019em] transition-colors',
        selected ? 'border-ember bg-ember text-graphite' : 'border-border bg-white hover:border-graphite',
        muted && !selected && 'text-muted-foreground line-through',
        muted && selected && 'line-through',
      )}
    >
      {children}
    </button>
  )
}

function OptionGroup({ label, value, children }: { label: string; value: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <span className="text-[14px] font-medium">
        {label}: <span className="font-normal text-muted-foreground">{value}</span>
      </span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

const PROMISES = [
  { Icon: BadgeCheck, title: 'Genuine brands', note: 'Only genuine brands' },
  { Icon: Truck, title: 'Delivery', note: 'Across Bangladesh' },
  { Icon: Smartphone, title: 'Easy checkout', note: 'With your phone number' },
]

/** The first in-stock variant, so the page opens on something that can be bought. */
const initialVariant = (variants: ProductVariant[]) => variants.find((v) => v.inStock) ?? variants[0]

function ProductDetail({ product }: { product: Product }) {
  const navigate = useNavigate()
  const { add } = useCart()
  const start = initialVariant(product.variants)
  const [weight, setWeight] = useState(start?.weight ?? '')
  const [flavour, setFlavour] = useState(start?.flavour ?? '')
  const [quantity, setQuantity] = useState(1)
  const [adding, setAdding] = useState<'cart' | 'buy' | null>(null)

  const atWeight = product.variants.filter((v) => v.weight === weight)
  const selected = product.variants.find((v) => v.weight === weight && v.flavour === flavour)

  const chooseWeight = (w: string) => {
    setWeight(w)
    // Keep the flavour if this weight has it; otherwise move to one that's in stock.
    if (!product.variants.some((v) => v.weight === w && v.flavour === flavour)) {
      const next = initialVariant(product.variants.filter((v) => v.weight === w))
      if (next) setFlavour(next.flavour)
    }
  }

  const addToCart = async (then: 'cart' | 'buy') => {
    if (!selected) return
    setAdding(then)
    try {
      await add(product, selected, quantity)
      if (then === 'buy') {
        navigate('/checkout')
      } else {
        toast.success('Added to your cart', {
          description: `${quantity} × ${product.title} (${selected.weight}, ${selected.flavour})`,
          action: { label: 'View cart', onClick: () => navigate('/cart') },
        })
      }
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setAdding(null)
    }
  }

  if (!selected) {
    return <p className="py-16 text-center text-muted-foreground">This product isn't available right now.</p>
  }

  const off = discountPercent(selected.price, selected.compareAtPrice)
  const tags = (
    <>
      {!!off && <span className="rounded-full bg-ember px-3 py-1 text-[12px] font-medium text-graphite">−{off}%</span>}
      {product.isFeatured && <span className="rounded-full bg-white px-3 py-1 text-[12px] font-medium text-graphite">Featured</span>}
      {!product.inStock && <span className="rounded-full bg-graphite px-3 py-1 text-[12px] font-medium text-white">Sold out</span>}
    </>
  )

  return (
    <div className="flex flex-col gap-8">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[13px] text-muted-foreground">
        <Link to="/" className="hover:text-graphite">
          Home
        </Link>
        <ChevronRight className="size-3.5 stroke-[1.5]" aria-hidden />
        {product.category && (
          <>
            <Link to={`/categories/${product.category.slug}`} className="hover:text-graphite">
              {product.category.title}
            </Link>
            <ChevronRight className="size-3.5 stroke-[1.5]" aria-hidden />
          </>
        )}
        <span className="line-clamp-1 text-graphite">{product.title}</span>
      </nav>

      <div className="grid gap-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14">
        <div className="md:sticky md:top-24 md:self-start">
          <Gallery product={product} tags={tags} />
        </div>

        <div className="flex flex-col gap-6">
          {/* Title */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2 text-[13px]">
              {product.brand && (
                <Link
                  to={`/brands/${product.brand.slug}`}
                  className="rounded-full bg-muted px-3 py-1 font-medium text-graphite transition-colors hover:bg-accent"
                >
                  {product.brand.name}
                </Link>
              )}
              {product.category && (
                <Link to={`/categories/${product.category.slug}`} className="accent-link text-muted-foreground">
                  {product.category.title}
                </Link>
              )}
            </div>
            <h1 className="text-[32px] leading-[1.08] font-light tracking-[-0.042em] lg:text-[48px] lg:leading-[1.04] lg:tracking-[-0.052em]">
              {product.title}
            </h1>
          </div>

          {/* Price, options and buttons in one panel */}
          <div className="flex flex-col gap-6 rounded-[20px] bg-muted p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <Price price={selected.price} compareAt={selected.compareAtPrice} size="lg" />
              <span
                className={cn(
                  'flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium',
                  selected.inStock ? 'bg-white text-graphite' : 'bg-graphite text-white',
                )}
              >
                {selected.inStock ? (
                  <>
                    <span className="size-1.5 rounded-full bg-ember" aria-hidden /> In stock
                  </>
                ) : (
                  'Out of stock'
                )}
              </span>
            </div>

            <OptionGroup label="Size" value={weight}>
              {product.options.weights.map((w) => (
                <OptionButton
                  key={w}
                  selected={w === weight}
                  muted={!product.variants.some((v) => v.weight === w && v.inStock)}
                  onClick={() => chooseWeight(w)}
                >
                  {w}
                </OptionButton>
              ))}
            </OptionGroup>

            <OptionGroup label="Flavour" value={flavour}>
              {atWeight.map((v) => (
                <OptionButton key={v.id} selected={v.flavour === flavour} muted={!v.inStock} onClick={() => setFlavour(v.flavour)}>
                  {v.flavour}
                </OptionButton>
              ))}
            </OptionGroup>

            <div className="flex flex-col gap-3 border-t border-border pt-5">
              <div className="flex flex-wrap items-center gap-3">
                <QuantityStepper value={quantity} onChange={setQuantity} max={MAX_QUANTITY_PER_LINE} disabled={!selected.inStock} />
                <Button size="lg" className="flex-1" disabled={!selected.inStock || adding !== null} onClick={() => addToCart('cart')}>
                  {adding === 'cart' ? <Loader2 className="animate-spin" /> : <ShoppingBag />}
                  Add to cart
                </Button>
              </div>
              <Button size="lg" variant="outline" className="w-full" disabled={!selected.inStock || adding !== null} onClick={() => addToCart('buy')}>
                {adding === 'buy' ? <Loader2 className="animate-spin" /> : <Zap />}
                Buy now
              </Button>
              {!selected.inStock && (
                <p className="text-[13px] text-muted-foreground">This size and flavour is out of stock. Try another option.</p>
              )}
              {selected.sku && <span className="text-[12px] text-muted-foreground">SKU {selected.sku}</span>}
            </div>
          </div>

          {/* Store promises */}
          <ul className="grid gap-3 sm:grid-cols-3">
            {PROMISES.map(({ Icon, title, note }) => (
              <li key={title} className="flex items-start gap-3 rounded-[15px] border border-border p-3.5 sm:flex-col sm:gap-2">
                <Icon className="size-5 shrink-0 stroke-[1.5] text-ember" />
                <span className="flex flex-col">
                  <span className="text-[13px] font-medium text-graphite">{title}</span>
                  <span className="text-[12px] leading-[1.35] text-muted-foreground">{note}</span>
                </span>
              </li>
            ))}
          </ul>

          {product.keyFeatures.length > 0 && (
            <div className="flex flex-col gap-3">
              <h2 className="text-[16px] font-medium tracking-[-0.022em]">Key features</h2>
              <ul className="flex flex-col gap-2.5 text-[14px] leading-[1.45]">
                {product.keyFeatures.map((f) => (
                  <li key={f} className="flex gap-3">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent">
                      <Check className="size-3 stroke-[2] text-ember" />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {product.description && (
        <section className="mt-8 grid gap-6 rounded-[20px] border border-border p-6 sm:p-10 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-14">
          <h2 className="text-[32px] leading-[1.08] font-light tracking-[-0.042em]">About this product</h2>
          <p className="max-w-3xl text-[16px] leading-[1.65] tracking-[-0.022em] whitespace-pre-line text-graphite">{product.description}</p>
        </section>
      )}

      <Related product={product} />
    </div>
  )
}

/** Other products from the same category (falling back to the brand), without this one. */
function Related({ product }: { product: Product }) {
  const by = product.category ? { category: product.category.slug } : product.brand ? { brand: product.brand.slug } : null
  const { data } = useQuery({
    queryKey: ['related', product.id],
    queryFn: () => catalogApi.products({ ...by, limit: 5 }),
    enabled: !!by,
    staleTime: 5 * 60_000,
  })
  const items = (data?.data ?? []).filter((p) => p.id !== product.id).slice(0, 4)
  if (!items.length) return null
  const moreTo = product.category ? `/categories/${product.category.slug}` : `/brands/${product.brand?.slug}`

  return (
    <section className="mt-8 flex flex-col gap-6">
      <div className="flex items-end justify-between gap-4">
        <h2 className="text-[32px] leading-[1.08] font-light tracking-[-0.042em]">You may also like</h2>
        <Link to={moreTo} className="accent-link shrink-0 pb-1 text-[14px]">
          See all
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-4">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  )
}
