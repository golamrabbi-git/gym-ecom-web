import { Link, useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight } from 'lucide-react'
import { ApiError } from '@/lib/api'
import { catalogApi } from '@/lib/endpoints'
import { errorMessage } from '@/lib/format'
import { Skeleton } from '@/components/ui/skeleton'
import { SubcategoryCard } from '@/components/category-card'
import { CollectionHeader } from '@/components/collection-header'
import { ProductListing } from '@/components/product-listing'
import { NotFoundPage } from './not-found-page'

export function CategoryPage() {
  const { slug = '' } = useParams()
  const { data, isPending, isError, error } = useQuery({ queryKey: ['category', slug], queryFn: () => catalogApi.category(slug) })

  if (isPending) return <Skeleton className="h-64 rounded-[20px]" />
  if (isError) {
    if (error instanceof ApiError && error.status === 404) return <NotFoundPage what="category" />
    return <p className="py-12 text-center text-destructive">{errorMessage(error)}</p>
  }
  const { category } = data

  return (
    <div className="flex flex-col gap-10">
      <CollectionHeader
        title={category.title}
        description={category.description}
        productCount={category.productCount}
        photos={[category.image, ...category.coverImages].filter((u): u is string => !!u)}
        eyebrow={
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[13px] text-muted-foreground">
            <Link to="/" className="hover:text-graphite">
              Home
            </Link>
            {category.ancestors.map((a) => (
              <span key={a.id} className="flex items-center gap-1">
                <ChevronRight className="size-3.5 stroke-[1.5]" aria-hidden />
                <Link to={`/categories/${a.slug}`} className="hover:text-graphite">
                  {a.title}
                </Link>
              </span>
            ))}
            <ChevronRight className="size-3.5 stroke-[1.5]" aria-hidden />
            <span className="text-graphite">{category.title}</span>
          </nav>
        }
      />

      {category.children.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-[23px] leading-[1.18] font-light tracking-[-0.037em]">Shop by type</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {category.children.map((c) => (
              <SubcategoryCard key={c.id} category={c} />
            ))}
          </div>
        </section>
      )}

      {/* Lists this category's products and those of all its subcategories. */}
      <ProductListing key={category.slug} category={category.slug} />
    </div>
  )
}
