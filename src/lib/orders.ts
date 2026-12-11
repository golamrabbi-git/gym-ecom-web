import type { DeliveryRates, OrderStatus, PaymentStatus } from './types'

/** The district that gets the inside-Dhaka delivery rate (same rule as the API). */
export const INSIDE_DHAKA = 'Dhaka'

/** Delivery charge for a district and subtotal: what the API will charge. */
export const deliveryCharge = (rates: DeliveryRates, district: string, subtotal: number) => {
  if (rates.freeOver > 0 && subtotal >= rates.freeOver) return 0
  return district === INSIDE_DHAKA ? rates.insideDhaka : rates.outsideDhaka
}

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Placed',
  confirmed: 'Confirmed',
  processing: 'Packing',
  shipped: 'On the way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  returned: 'Returned',
}

/** What each status means for the customer. */
export const STATUS_NOTES: Record<OrderStatus, string> = {
  pending: "We've got your order. We'll call you to confirm it.",
  confirmed: 'Your order is confirmed and will be packed soon.',
  processing: "We're packing your order.",
  shipped: 'Your order is with the courier.',
  delivered: 'Your order was delivered. Enjoy!',
  cancelled: 'This order was cancelled.',
  returned: 'This order was returned.',
}

export const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  unpaid: 'Pay on delivery',
  paid: 'Paid',
  refunded: 'Refunded',
}

/** The steps a normal order goes through, for the progress tracker. */
export const ORDER_STEPS: OrderStatus[] = ['pending', 'confirmed', 'processing', 'shipped', 'delivered']

/** Pill colours per status. */
export const statusTone = (status: OrderStatus) =>
  status === 'cancelled' || status === 'returned'
    ? 'bg-white text-muted-foreground'
    : status === 'delivered'
      ? 'bg-graphite text-white'
      : 'bg-ember text-graphite'

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

/** How many addresses a customer can save (same limit as the API). */
export const MAX_ADDRESSES = 10
