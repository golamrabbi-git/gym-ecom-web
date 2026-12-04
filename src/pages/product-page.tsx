import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Check, ChevronRight, Loader2 } from 'lucide-react'
import { ApiError } from '@/lib/api'
import { useCart } from '@/lib/cart-context'
import { catalogApi } from '@/lib/endpoints'
import { errorMessage } from '@/lib/format'
import { MAX_QUANTITY_PER_LINE } from '@/lib/guest-cart'
import type { Product, ProductVariant } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Price } from '@/components/price'
import { ProductImage } from '@/components/product-image'
import { QuantityStepper } from '@/components/quantity-stepper'
import { NotFoundPage } from './not-found-page'

export function ProductPage() {
  const { slug = '' } = useParams()
  const { data, isPending, isError, error } = useQuery({ queryKey: ['product', slug], queryFn: () => catalogApi.product(slug) })

  if (isPending) {
    return (
      <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
        <Skeleton className="aspect-square rounded-[15px]" />
        <div className="flex flex-col gap-4">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-40 w-full" />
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

function Gallery({ product }: { product: Product }) {
  const [index, setIndex] = useState(0)
  const images = product.images
  const current = images[index]
  return (
    <div className="flex flex-col gap-3">
      <ProductImage src={current?.url} alt={current?.alt || product.title} className="aspect-square rounded-[15px]" />
      {images.length > 1 && (
        <div className="grid grid-cols-5 gap-3">
          {images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === index}
              className={cn(
                'overflow-hidden rounded-[10px] border-[1.5px] transition-colors',
                i === index ? 'border-ember' : 'border-transparent hover:border-apricot',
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

function OptionButton({ selected, muted, onClick, children }: { selected: boolean; muted?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'min-w-14 rounded-[30px] border px-4 py-2.5 text-[14px] leading-none tracking-[-0.019em] transition-colors',
        selected ? 'border-ember bg-ember text-graphite' : 'border-graphite hover:border-ember',
        muted && !selected && 'border-border text-muted-foreground line-through',
        muted && selected && 'line-through',
      )}
    >
      {children}
    </button>
  )
}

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

      <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
        <Gallery product={product} />

        <div className="flex flex-col gap-7 md:sticky md:top-24 md:self-start">
          <div className="flex flex-col gap-3">
            {product.brand && (
              <Link to={`/brands/${product.brand.slug}`} className="accent-link w-fit text-[14px] text-graphite">
                {product.brand.name}
              </Link>
            )}
            <h1 className="text-[32px] leading-[1.08] font-light tracking-[-0.042em] lg:text-[48px] lg:leading-[1.04] lg:tracking-[-0.052em]">{product.title}</h1>
          </div>

          <div className="flex flex-col gap-2">
            <Price price={selected.price} compareAt={selected.compareAtPrice} size="lg" />
            <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
              {selected.inStock ? (
                <>
                  <Check className="size-4 stroke-[1.5] text-ember" /> In stock
                </>
              ) : (
                'Out of stock'
              )}
              {selected.sku && <span className="ml-2 text-[12px]">SKU {selected.sku}</span>}
            </span>
          </div>

          <div className="flex flex-col gap-3">
            <span className="text-[14px] font-medium">
              Size <span className="ml-1 font-normal text-muted-foreground">{weight}</span>
            </span>
            <div className="flex flex-wrap gap-2">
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
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <span className="text-[14px] font-medium">
              Flavour <span className="ml-1 font-normal text-muted-foreground">{flavour}</span>
            </span>
            <div className="flex flex-wrap gap-2">
              {atWeight.map((v) => (
                <OptionButton key={v.id} selected={v.flavour === flavour} muted={!v.inStock} onClick={() => setFlavour(v.flavour)}>
                  {v.flavour}
                </OptionButton>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
            <QuantityStepper
              value={quantity}
              onChange={setQuantity}
              max={MAX_QUANTITY_PER_LINE}
              disabled={!selected.inStock}
            />
            <Button size="lg" className="flex-1" disabled={!selected.inStock || adding !== null} onClick={() => addToCart('cart')}>
              {adding === 'cart' && <Loader2 className="animate-spin" />}
              Add to cart
            </Button>
            <Button size="lg" variant="outline" className="flex-1 sm:flex-none" disabled={!selected.inStock || adding !== null} onClick={() => addToCart('buy')}>
              {adding === 'buy' && <Loader2 className="animate-spin" />}
              Buy now
            </Button>
          </div>
          {!selected.inStock && (
            <p className="text-[13px] text-muted-foreground">This size and flavour is out of stock. Try another option.</p>
          )}

          {product.keyFeatures.length > 0 && (
            <div className="flex flex-col gap-3 rounded-[10px] border-[1.5px] border-apricot p-5">
              <h2 className="text-[16px] font-medium tracking-[-0.022em]">Key features</h2>
              <ul className="flex flex-col text-[14px] leading-[1.4]">
                {product.keyFeatures.map((f) => (
                  <li key={f} className="flex gap-2.5 border-b border-border py-2.5 last:border-b-0 last:pb-0">
                    <Check className="mt-0.5 size-4 shrink-0 stroke-[1.5] text-ember" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {product.description && (
        <section className="flex max-w-3xl flex-col gap-4 pt-12">
          <h2 className="text-[32px] leading-[1.08] font-light tracking-[-0.042em]">Description</h2>
          <p className="text-[16px] leading-[1.55] tracking-[-0.022em] whitespace-pre-line text-graphite">{product.description}</p>
        </section>
      )}
    </div>
  )
}
