import { ApiError } from './api'
import type { FieldError } from './types'

const taka = new Intl.NumberFormat('en-BD', { maximumFractionDigits: 0 })
/** 21990 -> "৳21,990" */
export const formatTaka = (amount: number) => `৳${taka.format(amount)}`

/** Percent saved against the compare-at price, rounded down; null when there is no saving. */
export const discountPercent = (price: number, compareAt: number | null) =>
  compareAt && compareAt > price ? Math.floor(((compareAt - price) / compareAt) * 100) : null

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')

/** A readable message for any error thrown by the API client. */
export const errorMessage = (err: unknown) => {
  if (err instanceof ApiError) return err.details[0]?.message ?? err.message
  if (err instanceof TypeError) return 'Cannot reach the store right now. Please check your connection.'
  return err instanceof Error ? err.message : 'Something went wrong'
}

/** Field-level errors from a 400 response, for react-hook-form's setError. */
export const fieldErrors = (err: unknown): FieldError[] => (err instanceof ApiError ? err.details : [])

/** "+8801712345678" -> "01712345678" for display; other numbers unchanged. */
export const displayPhone = (phone: string) => (phone.startsWith('+880') ? `0${phone.slice(4)}` : phone)

export const STORE_NAME = import.meta.env.VITE_STORE_NAME ?? 'Gym Store'
/** The sage announcement band across the top of every page. Empty hides it. */
export const ANNOUNCEMENT: string = import.meta.env.VITE_ANNOUNCEMENT ?? 'Authentic supplements, delivered across Bangladesh'
