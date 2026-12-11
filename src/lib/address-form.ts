import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { ordersApi, type AddressInput } from './endpoints'
import { displayPhone } from './format'
import type { Address, SavedAddress, User } from './types'

/** The address fields, checked the same way as the API (which has the final say). */
export const addressFormSchema = z.object({
  label: z.string().trim().max(30, 'At most 30 characters'),
  name: z.string().trim().min(1, "Enter the recipient's name").max(50, 'At most 50 characters'),
  phone: z
    .string()
    .trim()
    .min(1, 'Enter a phone number the courier can call')
    .regex(/^\+?[\d\s-]{8,20}$/, 'Enter a valid phone number, e.g. 01712345678'),
  district: z.string().min(1, 'Choose a district'),
  area: z.string().trim().min(2, 'Enter your area or thana').max(80, 'At most 80 characters'),
  street: z.string().trim().min(5, 'Enter your house, road and block').max(200, 'At most 200 characters'),
  note: z.string().trim().max(200, 'At most 200 characters'),
})
export type AddressFormValues = z.infer<typeof addressFormSchema>
export const ADDRESS_FIELDS = ['label', 'name', 'phone', 'district', 'area', 'street', 'note'] as const

/** An empty form, with the customer's own name and phone filled in. */
export const blankAddress = (user: Pick<User, 'name' | 'phone'>): AddressFormValues => ({
  label: '',
  name: user.name,
  phone: displayPhone(user.phone),
  district: '',
  area: '',
  street: '',
  note: '',
})

export const formValuesOf = (a: SavedAddress): AddressFormValues => ({
  label: a.label ?? '',
  name: a.name,
  phone: displayPhone(a.phone),
  district: a.district,
  area: a.area,
  street: a.street,
  note: a.note ?? '',
})

/** Form values -> API input (without the label, which only the address book uses). */
export const toAddressInput = ({ name, phone, district, area, street, note }: AddressFormValues): AddressInput => ({
  name,
  phone,
  district,
  area,
  street,
  note: note || null,
})

/** "Road 5, House 12, Mirpur 10, Dhaka" */
export const oneLine = (a: Pick<Address, 'street' | 'area' | 'district'>) => [a.street, a.area, a.district].join(', ')

/** Delivery rates, payment methods and districts. Rarely change, so cached for a while. */
export const useCheckoutOptions = () =>
  useQuery({ queryKey: ['checkout-options'], queryFn: ordersApi.checkoutOptions, staleTime: 5 * 60_000 })
