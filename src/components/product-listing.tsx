import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { SlidersHorizontal, X } from 'lucide-react'
import { catalogApi, type ProductListParams } from '@/lib/endpoints'
import { errorMessage } from '@/lib/format'
import type { CategoryNode, ProductSort } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Pagination } from './pagination'
import { ProductCard } from './product-card'

const PAGE_SIZE = 24
const GRID = 'grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 md:grid-cols-3'
const ANY = 'any' // Radix Select can't use an empty value
const SORTS: { value: ProductSort; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
]
// Filters kept in the URL, so a filtered page can be shared and survives a reload.
const FILTER_KEYS = ['q', 'category', 'brand', 'flavour', 'minPrice', 'maxPrice', 'inStock'] as const

const flatten = (nodes: CategoryNode[], depth = 0): { slug: string; title: string; depth: number }[] =>
  nodes.flatMap((n) => [{ slug: n.slug, title: n.title, depth }, ...flatten(n.children, depth + 1)])

const wholeNumber = (v: string | null) => (v && /^\d+$/.test(v) ? Number(v) : undefined)

interface Props {
  /** Fixed by the page (category or brand page); its filter is then not shown. */
  category?: string
  brand?: string
  /** Shown above the grid when nothing matches and no filter is set. */
  emptyMessage?: ReactNode
}

export function ProductListing({ category: fixedCategory, brand: fixedBrand, emptyMessage }: Props) {
  const [params, setParams] = useSearchParams()
  const get = (key: string) => params.get(key) ?? ''

  const update = (changes: Record<string, string | undefined>) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        if (!('page' in changes)) next.delete('page') // a new filter starts from page 1
        return next
      },
      { replace: true },
    )
  }

  const page = Math.max(1, wholeNumber(params.get('page')) ?? 1)
  const sort = (SORTS.some((s) => s.value === params.get('sort')) ? params.get('sort') : 'newest') as ProductSort
  const query: ProductListParams = {
    page,
    limit: PAGE_SIZE,
    sort,
    q: get('q') || undefined,
    category: fixedCategory ?? (get('category') || undefined),
    brand: fixedBrand ?? (get('brand') || undefined),
    flavour: get('flavour') || undefined,
    minPrice: wholeNumber(params.get('minPrice')),
    maxPrice: wholeNumber(params.get('maxPrice')),
    inStock: params.get('inStock') === 'true',
  }

  const { data, isPending, isError, error, isPlaceholderData } = useQuery({
    queryKey: ['products', query],
    queryFn: () => catalogApi.products(query),
    placeholderData: keepPreviousData,
  })

  const activeFilters = FILTER_KEYS.filter((k) => params.get(k))
  const clearFilters = () => update(Object.fromEntries(FILTER_KEYS.map((k) => [k, undefined])))

  const filters = (
    <Filters
      params={params}
      update={update}
      showCategory={!fixedCategory}
      showBrand={!fixedBrand}
      onClear={activeFilters.length ? clearFilters : undefined}
    />
  )

  return (
    <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10">
      <aside className="hidden lg:block" aria-label="Filters">
        {filters}
      </aside>

      <section className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-wrap items-center gap-3">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="lg:hidden">
                <SlidersHorizontal className="stroke-[1.5]" /> Filters{activeFilters.length > 0 && ` (${activeFilters.length})`}
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 overflow-y-auto">
              <SheetHeader>
                <SheetTitle>Filters</SheetTitle>
              </SheetHeader>
              <div className="px-4 pb-6">{filters}</div>
            </SheetContent>
          </Sheet>
          <p className="text-[14px] text-muted-foreground" aria-live="polite">
            {data ? `${data.total} ${data.total === 1 ? 'product' : 'products'}` : ' '}
            {get('q') && (
              <>
                {' '}
                for “<span className="text-foreground">{get('q')}</span>”
              </>
            )}
          </p>
          <div className="ml-auto flex items-center gap-2">
            <Label htmlFor="sort" className="hidden font-normal text-muted-foreground sm:flex">
              Sort by
            </Label>
            <Select value={sort} onValueChange={(v) => update({ sort: v === 'newest' ? undefined : v })}>
              <SelectTrigger id="sort" className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORTS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {isError && <p className="py-16 text-center text-destructive">{errorMessage(error)}</p>}

        {isPending && (
          <div className={GRID}>
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="flex flex-col gap-2">
                <Skeleton className="aspect-[4/5] w-full rounded-[20px]" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            ))}
          </div>
        )}

        {data && data.data.length === 0 && (
          <div className="flex flex-col items-start gap-4 rounded-[10px] border border-border p-10">
            <p className="text-[23px] leading-[1.18] font-light tracking-[-0.037em] text-inkwell">{activeFilters.length ? 'No products match these filters' : 'No products here yet'}</p>
            {activeFilters.length ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              emptyMessage
            )}
          </div>
        )}

        {data && data.data.length > 0 && (
          <div className={`${GRID} transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}>
            {data.data.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}

        {data && data.totalPages > 1 && (
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            onPageChange={(p) => {
              update({ page: p > 1 ? String(p) : undefined })
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          />
        )}
      </section>
    </div>
  )
}

interface FiltersProps {
  params: URLSearchParams
  update: (changes: Record<string, string | undefined>) => void
  showCategory: boolean
  showBrand: boolean
  onClear?: () => void
}

function Filters({ params, update, showCategory, showBrand, onClear }: FiltersProps) {
  const { data: tree } = useQuery({
    queryKey: ['categories', 'tree'],
    queryFn: catalogApi.categoryTree,
    staleTime: 5 * 60_000,
    enabled: showCategory,
  })
  const { data: brandList } = useQuery({ queryKey: ['brands'], queryFn: catalogApi.brands, staleTime: 5 * 60_000, enabled: showBrand })
  const categories = useMemo(() => flatten(tree?.categories ?? []), [tree])

  // The typed flavour updates the URL after a pause, not on every key.
  const [flavour, setFlavour] = useState(params.get('flavour') ?? '')
  const flavourTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(flavourTimer.current), [])
  const onFlavour = (value: string) => {
    setFlavour(value)
    window.clearTimeout(flavourTimer.current)
    flavourTimer.current = window.setTimeout(() => update({ flavour: value.trim() || undefined }), 400)
  }

  const [minPrice, setMinPrice] = useState(params.get('minPrice') ?? '')
  const [maxPrice, setMaxPrice] = useState(params.get('maxPrice') ?? '')
  const applyPrice = () => update({ minPrice: minPrice.trim() || undefined, maxPrice: maxPrice.trim() || undefined })

  return (
    <div className="flex flex-col gap-6 lg:rounded-[10px] lg:border lg:border-border lg:p-5">
      {showCategory && (
        <div className="flex flex-col gap-2">
          <Label>Category</Label>
          <Select value={params.get('category') || ANY} onValueChange={(v) => update({ category: v === ANY ? undefined : v })}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>All categories</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.slug} value={c.slug}>
                  <span style={{ paddingLeft: `${c.depth * 12}px` }}>{c.title}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {showBrand && (
        <div className="flex flex-col gap-2">
          <Label>Brand</Label>
          <Select value={params.get('brand') || ANY} onValueChange={(v) => update({ brand: v === ANY ? undefined : v })}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>All brands</SelectItem>
              {brandList?.brands.map((b) => (
                <SelectItem key={b.slug} value={b.slug}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="flavour">Flavour</Label>
        <Input id="flavour" value={flavour} onChange={(e) => onFlavour(e.target.value)} placeholder="e.g. Chocolate" />
      </div>

      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          applyPrice()
        }}
      >
        <Label htmlFor="min-price">Price (৳)</Label>
        <div className="flex items-center gap-2">
          <Input
            id="min-price"
            inputMode="numeric"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value.replace(/\D/g, ''))}
            onBlur={applyPrice}
            aria-label="Minimum price"
          />
          <span className="text-muted-foreground">to</span>
          <Input
            inputMode="numeric"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value.replace(/\D/g, ''))}
            onBlur={applyPrice}
            aria-label="Maximum price"
          />
        </div>
      </form>

      <label className="flex items-center gap-2 text-[14px]">
        <input
          type="checkbox"
          className="size-4 accent-ember"
          checked={params.get('inStock') === 'true'}
          onChange={(e) => update({ inStock: e.target.checked ? 'true' : undefined })}
        />
        In stock only
      </label>

      {onClear && (
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => {
            window.clearTimeout(flavourTimer.current)
            setFlavour('')
            setMinPrice('')
            setMaxPrice('')
            onClear()
          }}
        >
          <X /> Clear filters
        </Button>
      )}
    </div>
  )
}
