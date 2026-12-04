// The guest cart: kept in localStorage until the customer logs in or signs up,
// then merged into their account cart (POST /api/cart/merge) and cleared here.
import { useSyncExternalStore } from 'react'

export const MAX_QUANTITY_PER_LINE = 10
export const MAX_CART_LINES = 50

/** What the guest saw when adding: shown if the product disappears, and `price` flags a price change. */
export interface GuestLine {
  variantId: string
  quantity: number
  price: number
  title: string
  slug: string
  image: string | null
  weight: string
  flavour: string
  sku: string
}

const KEY = 'gymstore.cart'
const EMPTY: GuestLine[] = []
let cache: GuestLine[] | null = null
const listeners = new Set<() => void>()

const read = (): GuestLine[] => {
  if (cache) return cache
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    cache = Array.isArray(parsed) ? parsed.filter((l) => l && typeof l.variantId === 'string' && l.quantity > 0) : EMPTY
  } catch {
    cache = EMPTY
  }
  return cache!
}

const write = (lines: GuestLine[]) => {
  cache = lines.length ? lines : EMPTY
  try {
    if (lines.length) localStorage.setItem(KEY, JSON.stringify(lines))
    else localStorage.removeItem(KEY)
  } catch {
    /* storage full or blocked: the cart lives in memory for this visit */
  }
  listeners.forEach((l) => l())
}

// Another tab changed the cart.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return
    cache = null
    listeners.forEach((l) => l())
  })
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useGuestLines = () => useSyncExternalStore(subscribe, read, () => EMPTY)

export class GuestCartError extends Error {}

export const guestCart = {
  lines: read,
  /** Adds a variant or raises its quantity. Throws GuestCartError past the limits. */
  add(line: Omit<GuestLine, 'quantity'>, quantity: number) {
    const lines = read()
    const existing = lines.find((l) => l.variantId === line.variantId)
    const next = (existing?.quantity ?? 0) + quantity
    if (next > MAX_QUANTITY_PER_LINE) {
      throw new GuestCartError(`You can order at most ${MAX_QUANTITY_PER_LINE} of one item`)
    }
    if (!existing && lines.length >= MAX_CART_LINES) {
      throw new GuestCartError(`Your cart can hold at most ${MAX_CART_LINES} different items`)
    }
    write(
      existing
        ? lines.map((l) => (l.variantId === line.variantId ? { ...line, quantity: next } : l))
        : [...lines, { ...line, quantity: next }],
    )
  },
  setQuantity(variantId: string, quantity: number) {
    write(read().map((l) => (l.variantId === variantId ? { ...l, quantity } : l)))
  },
  remove(variantId: string) {
    write(read().filter((l) => l.variantId !== variantId))
  },
  /** Remember the current prices, clearing "price changed" notices. */
  acceptPrices(prices: Map<string, number>) {
    write(read().map((l) => (prices.has(l.variantId) ? { ...l, price: prices.get(l.variantId)! } : l)))
  },
  clear() {
    write([])
  },
}
