import { useQuery } from '@tanstack/react-query'
import { catalogApi } from '@/lib/endpoints'
import { errorMessage } from '@/lib/format'
import { Skeleton } from '@/components/ui/skeleton'
import { BrandLogoCard } from '@/components/brand-card'

export function BrandsPage() {
  const { data, isPending, isError, error } = useQuery({ queryKey: ['brands'], queryFn: catalogApi.brands, staleTime: 5 * 60_000 })
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[36px] leading-[1.04] font-extralight tracking-[-0.052em] sm:text-[52px] sm:tracking-[-0.056em]">Brands</h1>
        {data && (
          <span className="pb-2 text-[14px] text-muted-foreground">
            {data.brands.length} {data.brands.length === 1 ? 'brand' : 'brands'}
          </span>
        )}
      </div>
      {isError && <p className="text-destructive">{errorMessage(error)}</p>}
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
        {isPending && Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="aspect-[4/3] rounded-[20px]" />)}
        {data?.brands.map((b) => (
          <BrandLogoCard key={b.id} brand={b} />
        ))}
      </div>
      {data?.brands.length === 0 && <p className="text-muted-foreground">No brands yet.</p>}
    </div>
  )
}
