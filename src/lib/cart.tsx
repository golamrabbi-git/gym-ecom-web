import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useAuth } from './auth-context'
import { CartContext } from './cart-context'
import { cartApi } from './endpoints'
import { errorMessage } from './format'
import { guestCart, useGuestLines, type GuestLine } from './guest-cart'
import type { Cart, MergeSkipReason, Product, ProductVariant } from './types'

const EMPTY_CART: Cart = { items: [], itemCount: 0, subtotal: 0, hasIssues: false, updatedAt: null }
const USER_CART = ['cart', 'user'] as const

const SKIP_MESSAGES: Record<MergeSkipReason, string> = {
  unavailable: 'is no longer available',
  out_of_stock: 'is out of stock',
  quantity_reduced: 'was reduced to the quantity available',
  cart_full: 'did not fit (your cart is full)',
}

/** Lines whose product is gone come back without a title: show what the guest saved when adding. */
const withSnapshots = (cart: Cart, lines: GuestLine[]): Cart => {
  const saved = new Map(lines.map((l) => [l.variantId, l]))
  return {
    ...cart,
    items: cart.items.map((item) => {
      const s = saved.get(item.variantId)
      if (!s || item.title) return item
      return { ...item, title: s.title, slug: s.slug, image: s.image, weight: s.weight, flavour: s.flavour, sku: s.sku }
    }),
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const queryClient = useQueryClient()
  const guestLines = useGuestLines()
  const [merging, setMerging] = useState(false)
  const mergeStarted = useRef(false)
  const mode = status === 'authenticated' ? 'user' : 'guest'

  // Signed in with a guest cart in this browser: move it into the account cart, then forget it here.
  useEffect(() => {
    if (status !== 'authenticated') {
      mergeStarted.current = false
      return
    }
    const lines = guestCart.lines()
    if (!lines.length || mergeStarted.current) return
    mergeStarted.current = true
    setMerging(true)
    cartApi
      .merge(lines.map(({ variantId, quantity }) => ({ variantId, quantity })))
      .then(({ cart, skipped }) => {
        guestCart.clear()
        queryClient.setQueryData(USER_CART, cart)
        const titles = new Map(lines.map((l) => [l.variantId, `${l.title} (${l.weight}, ${l.flavour})`]))
        for (const { variantId, reason } of skipped) {
          toast.warning(`${titles.get(variantId) ?? 'An item'} ${SKIP_MESSAGES[reason]}`)
        }
      })
      .catch((err) => toast.error(`We couldn't move your cart to your account: ${errorMessage(err)}`))
      .finally(() => setMerging(false))
  }, [status, queryClient])

  const userCart = useQuery({
    queryKey: USER_CART,
    queryFn: async () => (await cartApi.get()).cart,
    enabled: mode === 'user' && !merging,
  })

  const guestPreview = useQuery({
    queryKey: ['cart', 'guest', guestLines.map((l) => [l.variantId, l.quantity, l.price])],
    queryFn: async () =>
      withSnapshots(
        (await cartApi.preview(guestLines.map(({ variantId, quantity, price }) => ({ variantId, quantity, price })))).cart,
        guestLines,
      ),
    enabled: mode === 'guest' && guestLines.length > 0,
    placeholderData: keepPreviousData,
  })

  const cart = mode === 'user' ? userCart.data : guestLines.length ? guestPreview.data : EMPTY_CART
  const isLoading =
    mode === 'user' ? merging || userCart.isPending : guestLines.length > 0 && guestPreview.isPending

  /** Runs a server-cart change and shows its result right away. */
  const onServer = useCallback(
    async (request: Promise<{ cart: Cart }>) => {
      queryClient.setQueryData(USER_CART, (await request).cart)
    },
    [queryClient],
  )

  const add = useCallback(
    async (product: Product, variant: ProductVariant, quantity: number) => {
      if (mode === 'user') return onServer(cartApi.add(variant.id, quantity))
      guestCart.add(
        {
          variantId: variant.id,
          price: variant.price,
          title: product.title,
          slug: product.slug,
          image: product.images[0]?.url ?? null,
          weight: variant.weight,
          flavour: variant.flavour,
          sku: variant.sku,
        },
        quantity,
      )
    },
    [mode, onServer],
  )

  const setQuantity = useCallback(
    async (variantId: string, quantity: number) => {
      if (mode === 'user') return onServer(cartApi.setQuantity(variantId, quantity))
      guestCart.setQuantity(variantId, quantity)
    },
    [mode, onServer],
  )

  const remove = useCallback(
    async (variantId: string) => {
      if (mode === 'user') return onServer(cartApi.remove(variantId))
      guestCart.remove(variantId)
    },
    [mode, onServer],
  )

  const clear = useCallback(async () => {
    if (mode === 'user') return onServer(cartApi.clear())
    guestCart.clear()
  }, [mode, onServer])

  const acceptPrices = useCallback(async () => {
    if (mode === 'user') return onServer(cartApi.acceptPrices())
    const current = guestPreview.data
    if (current) guestCart.acceptPrices(new Map(current.items.map((i) => [i.variantId, i.unitPrice])))
  }, [mode, onServer, guestPreview.data])

  const count = cart?.itemCount ?? (mode === 'guest' ? guestLines.reduce((n, l) => n + l.quantity, 0) : 0)

  const value = useMemo(
    () => ({ cart, isLoading, mode, count, add, setQuantity, remove, clear, acceptPrices }) as const,
    [cart, isLoading, mode, count, add, setQuantity, remove, clear, acceptPrices],
  )
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
