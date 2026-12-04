// Shapes returned by the API (gym-ecom-api). Prices are whole taka (BDT).

export interface FieldError {
  field: string
  message: string
}

export interface AccessToken {
  accessToken: string
}

export interface Paginated<T> {
  data: T[]
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface User {
  id: string
  name: string
  phone: string
  email: string | null
  avatar: string | null
  status: 'active' | 'suspended'
  createdAt: string
  updatedAt: string
}

/** Storefront extras on categories and brands, for their cards. */
export interface CardStats {
  /** Active products (for a category: in it and all its subcategories). */
  productCount: number
  /** Up to 3 product photos from the same products. */
  coverImages: string[]
}

export interface CategoryNode extends CardStats {
  id: string
  title: string
  slug: string
  description: string | null
  image: string | null
  parent: string | null
  children: CategoryNode[]
}

/** A category without its subtree. */
export type CategorySummary = Omit<CategoryNode, 'children'>

export interface CategoryRef {
  id: string
  title: string
  slug: string
}

export interface CategoryDetail extends CategorySummary {
  /** Breadcrumb, top-level first. */
  ancestors: CategoryRef[]
  /** Direct subcategories. */
  children: CategorySummary[]
}

export interface Brand extends CardStats {
  id: string
  name: string
  slug: string
  description: string | null
  logo: string | null
}

export interface BrandRef {
  id: string
  name: string
  slug: string
  logo: string | null
}

export interface ProductImage {
  url: string
  alt: string
}

/** A product in a list: the lowest active variant price as fromPrice. */
export interface ProductCard {
  id: string
  title: string
  slug: string
  brand: BrandRef | null
  category: CategoryRef | null
  image: ProductImage | null
  fromPrice: number
  compareAtPrice: number | null
  inStock: boolean
  isFeatured: boolean
}

/** A variant on the storefront: in stock or not, never the count. */
export interface ProductVariant {
  id: string
  sku: string
  weight: string
  flavour: string
  price: number
  compareAtPrice: number | null
  inStock: boolean
}

export interface Product {
  id: string
  title: string
  slug: string
  brand: BrandRef | null
  category: CategoryRef | null
  description: string | null
  keyFeatures: string[]
  images: ProductImage[]
  options: { weights: string[]; flavours: string[] }
  variants: ProductVariant[]
  isFeatured: boolean
  inStock: boolean
}

export interface FilterOptions {
  flavours: { name: string; count: number }[]
  price: { min: number; max: number } | null
}

export type ProductSort = 'newest' | 'price_asc' | 'price_desc'

export type CartLineStatus = 'ok' | 'price_changed' | 'insufficient_stock' | 'out_of_stock' | 'unavailable'

export interface CartLine {
  variantId: string
  productId: string | null
  title: string | null
  slug: string | null
  image: string | null
  sku: string | null
  weight: string | null
  flavour: string | null
  unitPrice: number
  compareAtPrice: number | null
  quantity: number
  lineTotal: number
  status: CartLineStatus
  previousPrice: number | null
}

export interface Cart {
  items: CartLine[]
  itemCount: number
  subtotal: number
  hasIssues: boolean
  updatedAt: string | null
}

export type MergeSkipReason = 'unavailable' | 'out_of_stock' | 'quantity_reduced' | 'cart_full'
