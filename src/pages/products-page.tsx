import { ProductListing } from '@/components/product-listing'

export function ProductsPage() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-[36px] leading-[1.04] font-extralight tracking-[-0.052em] sm:text-[52px] sm:tracking-[-0.056em]">All products</h1>
      <ProductListing />
    </div>
  )
}
