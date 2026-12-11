import { api } from './api'
import type {
  AccessToken,
  Address,
  Brand,
  Cart,
  CategoryDetail,
  CategoryNode,
  CheckoutOptions,
  FilterOptions,
  MergeSkipReason,
  CouponOffer,
  Order,
  Paginated,
  PaymentMethod,
  SavedAddress,
  Product,
  ProductCard,
  ProductSort,
  User,
} from './types'

// ---- Catalog (public) ----

export interface ProductListParams {
  page?: number
  limit?: number
  q?: string
  /** Id or slug. Includes products in all its subcategories. */
  category?: string
  /** Id or slug. */
  brand?: string
  flavour?: string
  minPrice?: number
  maxPrice?: number
  inStock?: boolean
  featured?: boolean
  sort?: ProductSort
}

export const catalogApi = {
  categoryTree: () => api<{ categories: CategoryNode[] }>('/categories'),
  category: (slug: string) => api<{ category: CategoryDetail }>(`/categories/${encodeURIComponent(slug)}`),
  brands: () => api<{ brands: Brand[] }>('/brands'),
  products: ({ inStock, featured, ...params }: ProductListParams) =>
    api<Paginated<ProductCard>>('/products', {
      query: { ...params, ...(inStock && { inStock: 'true' }), ...(featured && { featured: 'true' }) },
    }),
  /** Flavours (with product counts) and the price range the filters can offer, for a category, brand or search. */
  filterOptions: (params: Pick<ProductListParams, 'category' | 'brand' | 'q'>) =>
    api<FilterOptions>('/products/filters', { query: params }),
  product: (slug: string) => api<{ product: Product }>(`/products/${encodeURIComponent(slug)}`),
}

// ---- Customer account ----

export interface RegisterInput {
  name: string
  phone: string
  password: string
  email?: string
}

export interface ProfileInput {
  name?: string
  phone?: string
  /** null removes it. */
  email?: string | null
}

type Session = AccessToken & { user: User }

export const authApi = {
  /** Checkout by phone: true = ask for the password, false = sign up. */
  checkPhone: (phone: string) => api<{ exists: boolean }>('/auth/check-phone', { method: 'POST', body: { phone }, auth: false }),
  login: (phone: string, password: string) =>
    api<Session>('/auth/login', { method: 'POST', body: { phone, password }, auth: false }),
  register: (body: RegisterInput) => api<Session>('/auth/register', { method: 'POST', body, auth: false }),
  logout: () => api<void>('/auth/logout', { method: 'POST', auth: false }),
  me: () => api<{ user: User }>('/auth/me', { auth: true }),
  updateMe: (body: ProfileInput) => api<{ user: User }>('/auth/me', { method: 'PATCH', body, auth: true }),
  uploadAvatar: (file: File) => {
    const form = new FormData()
    form.append('avatar', file)
    return api<{ user: User }>('/auth/me/avatar', { method: 'PUT', body: form, auth: true })
  },
  removeAvatar: () => api<{ user: User }>('/auth/me/avatar', { method: 'DELETE', auth: true }),
}

// ---- Cart ----

export interface GuestLineInput {
  variantId: string
  quantity: number
  /** The price the guest saw when adding: flags a price change, never charged. */
  price?: number
}

export const cartApi = {
  get: () => api<{ cart: Cart }>('/cart', { auth: true }),
  add: (variantId: string, quantity: number) =>
    api<{ cart: Cart }>('/cart/items', { method: 'POST', body: { variantId, quantity }, auth: true }),
  setQuantity: (variantId: string, quantity: number) =>
    api<{ cart: Cart }>(`/cart/items/${variantId}`, { method: 'PATCH', body: { quantity }, auth: true }),
  remove: (variantId: string) => api<{ cart: Cart }>(`/cart/items/${variantId}`, { method: 'DELETE', auth: true }),
  clear: () => api<{ cart: Cart }>('/cart', { method: 'DELETE', auth: true }),
  acceptPrices: () => api<{ cart: Cart }>('/cart/accept-prices', { method: 'POST', auth: true }),
  merge: (items: GuestLineInput[]) =>
    api<{ cart: Cart; skipped: { variantId: string; reason: MergeSkipReason }[] }>('/cart/merge', {
      method: 'POST',
      body: { items },
      auth: true,
    }),
  /** A guest's browser cart, checked against the catalog. Nothing is stored. */
  preview: (items: GuestLineInput[]) =>
    api<{ cart: Cart }>('/cart/preview', { method: 'POST', body: { items }, auth: false }),
}

// ---- Orders ----

/** An address as typed; the API works out the division from the district. Empty note = none. */
export type AddressInput = Omit<Address, 'division' | 'note'> & { note?: string | null }

export type PlaceOrderInput = (
  | { addressId: string }
  /** A typed address; `saveAddress` adds it to the address book too. */
  | { address: AddressInput; saveAddress?: boolean }
) & {
  paymentMethod?: PaymentMethod
  /** The total the customer saw. If the delivery charge or discount changed since, the API refuses (409 total_changed). */
  expectedTotal?: number
  /** Checked again when placing; a coupon that no longer applies is refused (409, detail field couponCode). */
  couponCode?: string
}

export const ordersApi = {
  /** Delivery rates, payment methods and districts for the checkout form. */
  checkoutOptions: () => api<CheckoutOptions>('/orders/checkout-options', { auth: false }),
  /** Places the signed-in customer's cart as an order and empties the cart. */
  place: (body: PlaceOrderInput) => api<{ order: Order }>('/orders', { method: 'POST', body: { paymentMethod: 'cod', ...body }, auth: true }),
  list: (page = 1, limit = 10) => api<Paginated<Order>>('/orders', { query: { page, limit }, auth: true }),
  get: (number: string) => api<{ order: Order }>(`/orders/${encodeURIComponent(number)}`, { auth: true }),
  cancel: (number: string) => api<{ order: Order }>(`/orders/${encodeURIComponent(number)}/cancel`, { method: 'POST', auth: true }),
  /** The order's invoice as a PDF. */
  invoice: (number: string) => api<Blob>(`/orders/${encodeURIComponent(number)}/invoice`, { auth: true, as: 'blob' }),
  /** What a coupon code takes off the current cart. 400 with detail field couponCode says why it can't be used. */
  checkCoupon: (code: string) =>
    api<{ coupon: CouponOffer; discount: number; subtotal: number }>('/orders/coupon', { method: 'POST', body: { code }, auth: true }),
}

// ---- Address book ----

export type SavedAddressInput = AddressInput & { label?: string | null; isDefault?: boolean }

export const addressesApi = {
  /** The default first, then the most recently changed. */
  list: () => api<{ addresses: SavedAddress[] }>('/addresses', { auth: true }),
  create: (body: SavedAddressInput) => api<{ address: SavedAddress }>('/addresses', { method: 'POST', body, auth: true }),
  update: (id: string, body: Partial<SavedAddressInput>) =>
    api<{ address: SavedAddress }>(`/addresses/${id}`, { method: 'PATCH', body, auth: true }),
  makeDefault: (id: string) => api<{ addresses: SavedAddress[] }>(`/addresses/${id}/default`, { method: 'POST', auth: true }),
  /** Returns the remaining addresses (the default may have moved). */
  remove: (id: string) => api<{ addresses: SavedAddress[] }>(`/addresses/${id}`, { method: 'DELETE', auth: true }),
}
