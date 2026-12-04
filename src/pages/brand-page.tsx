import { Link, useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { catalogApi } from '@/lib/endpoints'
import { errorMessage } from '@/lib/format'
import { Skeleton } from '@/components/ui/skeleton'
import { CollectionHeader } from '@/components/collection-header'
import { ProductListing } from '@/components/product-listing'
import { NotFoundPage } from './not-found-page'

export function BrandPage() {
  const { slug = '' } = useParams()
  const { data, isPending, isError, error } = useQuery({ queryKey: ['brands'], queryFn: catalogApi.brands, staleTime: 5 * 60_000 })

  if (isPending) return <Skeleton className="h-64 rounded-[20px]" />
  if (isError) return <p className="py-16 text-center text-destructive">{errorMessage(error)}</p>
  const brand = data.brands.find((b) => b.slug === slug)
  if (!brand) return <NotFoundPage what="brand" />

  return (
    <div className="flex flex-col gap-10">
      <CollectionHeader
        title={brand.name}
        description={brand.description}
        productCount={brand.productCount}
        photos={brand.coverImages}
        logo={brand.logo}
        eyebrow={
          <Link to="/brands" className="accent-link w-fit text-[13px] text-muted-foreground">
            All brands
          </Link>
        }
      />
      <ProductListing key={brand.slug} brand={brand.slug} />
    </div>
  )
}
