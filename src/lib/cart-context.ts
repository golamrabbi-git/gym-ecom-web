import { createContext, useContext } from 'react'
import type { Cart, Product, ProductVariant } from './types'

export interface CartContextValue {
  /** The cart as the API checked it (live prices, line statuses). Undefined while loading. */
  cart: Cart | undefined
  isLoading: boolean
  /** Guests keep the cart in this browser; signed-in customers on the server. */
  mode: 'guest' | 'user'
  /** Number of units, for the header badge. */
  count: number
  add: (product: Product, variant: ProductVariant, quantity: number) => Promise<void>
  setQuantity: (variantId: string, quantity: number) => Promise<void>
  remove: (variantId: string) => Promise<void>
  clear: () => Promise<void>
  acceptPrices: () => Promise<void>
}

export const CartContext = createContext<CartContextValue | null>(null)

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}
