import { useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Check, ChevronDown, SlidersHorizontal, X } from 'lucide-react'
import { catalogApi, type ProductListParams } from '@/lib/endpoints'
import { errorMessage, formatTaka } from '@/lib/format'
import type { CategoryNode, ProductSort } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Pagination } from './pagination'
import { ProductCard } from './product-card'

const PAGE_SIZE = 24
const GRID = 'grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 md:grid-cols-3'
const SORTS: { value: ProductSort; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
]
// Filters kept in the URL, so a filtered page can be shared and survives a reload.
const FILTER_KEYS = ['q', 'category', 'brand', 'flavour', 'minPrice', 'maxPrice', 'inStock'] as const
// Quick price ranges in taka; only those overlapping the products' price range are offered.
const PRICE_BANDS: { min?: number; max?: number }[] = [{ max: 3000 }, { min: 3000, max: 6000 }, { min: 6000, max: 10000 }, { min: 10000 }]
const SHOW_FIRST = 8

type Update = (changes: Record<string, string | undefined>) => void
type Flat = { slug: string; title: string; depth: number; count: number }

const flatten = (nodes: CategoryNode[], depth = 0): Flat[] =>
  nodes.flatMap((n) => [{ slug: n.slug, title: n.title, depth, count: n.productCount }, ...flatten(n.children, depth + 1)])

const wholeNumber = (v: string | null) => (v && /^\d+$/.test(v) ? Number(v) : undefined)

const bandLabel = ({ min, max }: { min?: number; max?: number }) =>
  min === undefined ? `Under ${formatTaka(max!)}` : max === undefined ? `${formatTaka(min)}+` : `${formatTaka(min)}–${formatTaka(max)}`

interface Props {
  /** Fixed by the page (category or brand page); its filter is then not shown. */
  category?: string
  brand?: string
  /** Shown above the grid when nothing matches and no filter is set. */
  emptyMessage?: ReactNode
}

export function ProductListing({ category: fixedCategory, brand: fixedBrand, emptyMessage }: Props) {
  const [params, setParams] = useSearchParams()
  const [sheetOpen, setSheetOpen] = useState(false)
  const get = (key: string) => params.get(key) ?? ''

  const update: Update = (changes) => {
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

  // Shared (cached) with the filter panel; used here to name the active filters.
  const { data: tree } = useQuery({ queryKey: ['categories', 'tree'], queryFn: catalogApi.categoryTree, staleTime: 5 * 60_000, enabled: !fixedCategory })
  const { data: brandList } = useQuery({ queryKey: ['brands'], queryFn: catalogApi.brands, staleTime: 5 * 60_000, enabled: !fixedBrand })
  const categories = useMemo(() => flatten(tree?.categories ?? []), [tree])

  const activeFilters = FILTER_KEYS.filter((k) => params.get(k))
  const clearFilters = () => update(Object.fromEntries(FILTER_KEYS.map((k) => [k, undefined])))

  // One removable chip per active filter (price range as one chip).
  const chips: { key: string; label: string; clear: Record<string, undefined> }[] = []
  if (get('q')) chips.push({ key: 'q', label: `“${get('q')}”`, clear: { q: undefined } })
  if (get('category'))
    chips.push({ key: 'category', label: categories.find((c) => c.slug === get('category'))?.title ?? get('category'), clear: { category: undefined } })
  if (get('brand'))
    chips.push({ key: 'brand', label: brandList?.brands.find((b) => b.slug === get('brand'))?.name ?? get('brand'), clear: { brand: undefined } })
  if (get('flavour')) chips.push({ key: 'flavour', label: get('flavour'), clear: { flavour: undefined } })
  if (query.minPrice !== undefined || query.maxPrice !== undefined)
    chips.push({ key: 'price', label: bandLabel({ min: query.minPrice, max: query.maxPrice }), clear: { minPrice: undefined, maxPrice: undefined } })
  if (query.inStock) chips.push({ key: 'inStock', label: 'In stock', clear: { inStock: undefined } })

  const filters = (
    <Filters
      params={params}
      update={update}
      categories={fixedCategory ? null : categories}
      brands={fixedBrand ? null : (brandList?.brands ?? [])}
      scope={{ category: query.category, brand: query.brand, q: query.q }}
    />
  )
  const count = data ? `${data.total} ${data.total === 1 ? 'product' : 'products'}` : ''

  return (
    <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">
      <aside className="hidden lg:block" aria-label="Filters">
        <div className="sticky top-24 flex max-h-[calc(100vh-7rem)] flex-col overflow-hidden rounded-[20px] bg-muted">
          <div className="flex items-center justify-between px-5 pt-5 pb-1">
            <span className="flex items-center gap-2 text-[16px] font-medium tracking-[-0.022em]">
              <SlidersHorizontal className="size-4 stroke-[1.5]" /> Filters
            </span>
            {activeFilters.length > 0 && (
              <button type="button" onClick={clearFilters} className="accent-link text-[13px] text-muted-foreground">
                Clear all
              </button>
            )}
          </div>
          <div className="overflow-y-auto px-5 pb-5">{filters}</div>
        </div>
      </aside>

      <section className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-wrap items-center gap-3">
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" className="lg:hidden">
                <SlidersHorizontal className="stroke-[1.5]" /> Filters
                {activeFilters.length > 0 && (
                  <span className="flex size-5 items-center justify-center rounded-full bg-ember text-[11px] font-medium text-graphite">
                    {activeFilters.length}
                  </span>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex w-[22rem] max-w-[90vw] flex-col gap-0 p-0">
              <SheetHeader className="flex-row items-center justify-between border-b border-border px-5 py-4">
                <SheetTitle>Filters</SheetTitle>
                {activeFilters.length > 0 && (
                  <button type="button" onClick={clearFilters} className="accent-link mr-8 text-[13px] text-muted-foreground">
                    Clear all
                  </button>
                )}
              </SheetHeader>
              <div className="flex-1 overflow-y-auto px-5">{filters}</div>
              <SheetFooter className="border-t border-border p-4">
                <Button size="lg" className="w-full" onClick={() => setSheetOpen(false)}>
                  {data ? `Show ${count}` : 'Show products'}
                </Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>
          <p className="text-[14px] text-muted-foreground" aria-live="polite">
            {count}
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

        {chips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {chips.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => update(c.clear)}
                aria-label={`Remove filter ${c.label}`}
                className="group flex items-center gap-1.5 rounded-full bg-graphite py-1.5 pr-2 pl-3.5 text-[13px] text-white transition-colors hover:bg-ember hover:text-graphite"
              >
                {c.label}
                <X className="size-3.5 stroke-[2] opacity-70 group-hover:opacity-100" />
              </button>
            ))}
            {chips.length > 1 && (
              <button type="button" onClick={clearFilters} className="accent-link ml-1 text-[13px] text-muted-foreground">
                Clear all
              </button>
            )}
          </div>
        )}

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
          <div className="flex flex-col items-start gap-4 rounded-[20px] bg-muted p-8 sm:p-10">
            <p className="text-[23px] leading-[1.18] font-light tracking-[-0.037em] text-inkwell">
              {activeFilters.length ? 'No products match these filters' : 'No products here yet'}
            </p>
            {activeFilters.length ? (
              <>
                <p className="text-[14px] text-muted-foreground">Try removing a filter or widening the price range.</p>
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              </>
            ) : (
              emptyMessage
            )}
          </div>
        )}

        {data && data.data.length > 0 && (
          <div className={cn(GRID, 'transition-opacity', isPlaceholderData && 'opacity-60')}>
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

/** A collapsible filter group. */
function Section({ title, value, children, defaultOpen = true }: { title: string; value?: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-border py-4 last:border-b-0">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-2 text-left">
        <span className="text-[14px] font-medium text-graphite">{title}</span>
        {value && <span className="truncate text-[12px] text-ember">{value}</span>}
        <ChevronDown className={cn('ml-auto size-4 shrink-0 stroke-[1.5] text-muted-foreground transition-transform duration-200', open && 'rotate-180')} />
      </button>
      {open && <div className="pt-3 duration-200 animate-in fade-in slide-in-from-top-1">{children}</div>}
    </div>
  )
}

/** A selectable row with a count, for categories and brands. */
function OptionRow({ selected, label, count, depth = 0, onClick }: { selected: boolean; label: string; count?: number; depth?: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      style={{ paddingLeft: `${8 + depth * 14}px` }}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-[10px] py-1.5 pr-2 text-left text-[14px] transition-colors',
        selected ? 'bg-white font-medium text-graphite' : 'text-graphite/80 hover:bg-white/60 hover:text-graphite',
      )}
    >
      <span
        className={cn(
          'flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors',
          selected ? 'border-ember bg-ember' : 'border-graphite/30 bg-white',
        )}
      >
        {selected && <Check className="size-2.5 stroke-[3] text-graphite" />}
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count !== undefined && <span className="text-[12px] text-muted-foreground tabular-nums">{count}</span>}
    </button>
  )
}

/** Shows the first few items, with a "Show all" toggle for the rest. */
function ShowMore<T>({ items, render }: { items: T[]; render: (item: T) => ReactNode }) {
  const [all, setAll] = useState(false)
  const shown = all ? items : items.slice(0, SHOW_FIRST)
  return (
    <>
      {shown.map(render)}
      {items.length > SHOW_FIRST && (
        <button type="button" onClick={() => setAll((a) => !a)} className="accent-link mt-1 w-fit pl-2 text-[13px] text-muted-foreground">
          {all ? 'Show less' : `Show all ${items.length}`}
        </button>
      )}
    </>
  )
}

interface FiltersProps {
  params: URLSearchParams
  update: Update
  /** null when the page fixes the category (or brand). */
  categories: Flat[] | null
  brands: { slug: string; name: string; productCount: number }[] | null
  /** What the flavour and price options are worked out for. */
  scope: Pick<ProductListParams, 'category' | 'brand' | 'q'>
}

function Filters({ params, update, categories, brands, scope }: FiltersProps) {
  const { data: options } = useQuery({
    queryKey: ['product-filters', scope],
    queryFn: () => catalogApi.filterOptions(scope),
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
  })

  const category = params.get('category') ?? ''
  const brand = params.get('brand') ?? ''
  const flavour = params.get('flavour') ?? ''
  const minPrice = params.get('minPrice') ?? ''
  const maxPrice = params.get('maxPrice') ?? ''
  const inStock = params.get('inStock') === 'true'

  const range = options?.price
  const bands = range ? PRICE_BANDS.filter((b) => (b.max === undefined || b.max > range.min) && (b.min === undefined || b.min < range.max)) : []
  const priceValue = minPrice || maxPrice ? bandLabel({ min: wholeNumber(minPrice), max: wholeNumber(maxPrice) }) : undefined

  return (
    <div className="flex flex-col">
      <div className="border-b border-border py-4">
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span className="text-[14px] font-medium text-graphite">In stock only</span>
          <button
            type="button"
            role="switch"
            aria-checked={inStock}
            onClick={() => update({ inStock: inStock ? undefined : 'true' })}
            className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', inStock ? 'bg-ember' : 'bg-graphite/20')}
          >
            <span className={cn('absolute top-1 left-1 size-4 rounded-full bg-white transition-transform duration-200', inStock && 'translate-x-5')} />
          </button>
        </label>
      </div>

      {categories && (
        <Section title="Category" value={categories.find((c) => c.slug === category)?.title}>
          <div className="flex flex-col gap-0.5">
            <OptionRow selected={!category} label="All categories" onClick={() => update({ category: undefined })} />
            <ShowMore
              items={categories}
              render={(c) => (
                <OptionRow
                  key={c.slug}
                  selected={c.slug === category}
                  label={c.title}
                  count={c.count}
                  depth={c.depth}
                  onClick={() => update({ category: c.slug === category ? undefined : c.slug })}
                />
              )}
            />
          </div>
        </Section>
      )}

      {brands && (
        <Section title="Brand" value={brands.find((b) => b.slug === brand)?.name}>
          <div className="flex flex-col gap-0.5">
            <OptionRow selected={!brand} label="All brands" onClick={() => update({ brand: undefined })} />
            <ShowMore
              items={[...brands].sort((a, b) => b.productCount - a.productCount)}
              render={(b) => (
                <OptionRow
                  key={b.slug}
                  selected={b.slug === brand}
                  label={b.name}
                  count={b.productCount}
                  onClick={() => update({ brand: b.slug === brand ? undefined : b.slug })}
                />
              )}
            />
          </div>
        </Section>
      )}

      <Section title="Price" value={priceValue}>
        <div className="flex flex-col gap-3">
          {bands.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {bands.map((b) => {
                const on = minPrice === (b.min?.toString() ?? '') && maxPrice === (b.max?.toString() ?? '')
                return (
                  <button
                    key={bandLabel(b)}
                    type="button"
                    aria-pressed={on}
                    onClick={() => update(on ? { minPrice: undefined, maxPrice: undefined } : { minPrice: b.min?.toString(), maxPrice: b.max?.toString() })}
                    className={cn(
                      'rounded-full border px-3 py-1.5 text-[12px] transition-colors',
                      on ? 'border-ember bg-ember text-graphite' : 'border-transparent bg-white text-graphite hover:border-graphite',
                    )}
                  >
                    {bandLabel(b)}
                  </button>
                )
              })}
            </div>
          )}
          {/* Keyed by the URL values, so presets and "Clear" refill the boxes. */}
          <PriceInputs key={`${minPrice}-${maxPrice}`} min={minPrice} max={maxPrice} range={range ?? null} update={update} />
        </div>
      </Section>

      {options && options.flavours.length > 0 && (
        <Section title="Flavour" value={flavour || undefined}>
          <div className="flex flex-wrap gap-1.5">
            <ShowMore
              items={options.flavours}
              render={(f) => {
                const on = f.name.toLowerCase() === flavour.toLowerCase()
                return (
                  <button
                    key={f.name}
                    type="button"
                    aria-pressed={on}
                    onClick={() => update({ flavour: on ? undefined : f.name })}
                    className={cn(
                      'flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] transition-colors',
                      on ? 'border-ember bg-ember text-graphite' : 'border-transparent bg-white text-graphite hover:border-graphite',
                    )}
                  >
                    {f.name}
                    <span className={cn('tabular-nums', on ? 'text-graphite/70' : 'text-muted-foreground')}>{f.count}</span>
                  </button>
                )
              }}
            />
          </div>
        </Section>
      )}
    </div>
  )
}

function PriceInputs({ min, max, range, update }: { min: string; max: string; range: { min: number; max: number } | null; update: Update }) {
  const [lo, setLo] = useState(min)
  const [hi, setHi] = useState(max)
  const changed = lo !== min || hi !== max
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        update({ minPrice: lo || undefined, maxPrice: hi || undefined })
      }}
    >
      <div className="flex items-center gap-2">
        <Input
          inputMode="numeric"
          placeholder={range ? `৳${range.min}` : 'Min'}
          value={lo}
          onChange={(e) => setLo(e.target.value.replace(/\D/g, ''))}
          aria-label="Minimum price in taka"
          className="h-10 bg-white"
        />
        <span className="text-muted-foreground">–</span>
        <Input
          inputMode="numeric"
          placeholder={range ? `৳${range.max}` : 'Max'}
          value={hi}
          onChange={(e) => setHi(e.target.value.replace(/\D/g, ''))}
          aria-label="Maximum price in taka"
          className="h-10 bg-white"
        />
      </div>
      {changed && (
        <Button type="submit" size="sm" className="w-full">
          Apply price
        </Button>
      )}
      {range && !changed && (
        <span className="text-[12px] text-muted-foreground">
          Prices here run from {formatTaka(range.min)} to {formatTaka(range.max)}.
        </span>
      )}
    </form>
  )
}
