import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ArrowLeft, Loader2, MapPin, Pencil, Phone, Plus, Star, Trash2 } from 'lucide-react'
import {
  ADDRESS_FIELDS,
  addressFormSchema,
  blankAddress,
  formValuesOf,
  toAddressInput,
  useCheckoutOptions,
  type AddressFormValues,
} from '@/lib/address-form'
import { useAuth } from '@/lib/auth-context'
import { addressesApi } from '@/lib/endpoints'
import { displayPhone, errorMessage, fieldErrors } from '@/lib/format'
import { MAX_ADDRESSES } from '@/lib/orders'
import type { SavedAddress, User } from '@/lib/types'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { AddressFields } from '@/components/address-fields'

const QUERY_KEY = ['addresses']

export function AddressesPage() {
  const { status, user } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <Skeleton className="h-96 rounded-[20px]" />
  if (status !== 'authenticated' || !user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <AddressBook user={user} />
}

/** What the edit dialog is showing: a new address, or an existing one. */
type Editing = { mode: 'new' } | { mode: 'edit'; address: SavedAddress }

function AddressBook({ user }: { user: User }) {
  const queryClient = useQueryClient()
  const { data, isPending, error } = useQuery({ queryKey: QUERY_KEY, queryFn: async () => (await addressesApi.list()).addresses })
  const [editing, setEditing] = useState<Editing | null>(null)
  const [toDelete, setToDelete] = useState<SavedAddress | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const addresses = data ?? []
  const full = addresses.length >= MAX_ADDRESSES

  const run = async (id: string, action: () => Promise<{ addresses: SavedAddress[] }>, success: string) => {
    setBusyId(id)
    try {
      queryClient.setQueryData(QUERY_KEY, (await action()).addresses)
      toast.success(success)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <Link to="/account" className="accent-link flex w-fit items-center gap-1.5 text-[14px]">
          <ArrowLeft className="size-4 stroke-[1.5]" /> My account
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-[36px] leading-[1.04] font-extralight tracking-[-0.052em] sm:text-[52px] sm:tracking-[-0.056em]">My addresses</h1>
          {addresses.length > 0 && (
            <Button onClick={() => setEditing({ mode: 'new' })} disabled={full}>
              <Plus /> Add address
            </Button>
          )}
        </div>
        {full && <p className="text-[13px] text-muted-foreground">You can save up to {MAX_ADDRESSES} addresses. Delete one to add another.</p>}
      </div>

      {isPending ? (
        <div className="grid gap-3 md:grid-cols-2">
          <Skeleton className="h-48 rounded-[20px]" />
          <Skeleton className="h-48 rounded-[20px]" />
        </div>
      ) : error ? (
        <p className="rounded-[20px] bg-accent p-5 text-[14px]">{errorMessage(error)}</p>
      ) : addresses.length === 0 ? (
        <div className="flex flex-col items-start gap-5 rounded-[20px] bg-muted p-8 sm:p-12">
          <span className="flex size-16 items-center justify-center rounded-full bg-white">
            <MapPin className="size-7 stroke-[1.5] text-ember" />
          </span>
          <h2 className="text-[32px] leading-[1.08] font-light tracking-[-0.042em]">No saved addresses</h2>
          <p className="text-[16px] text-muted-foreground">Save where you want your orders delivered, and pick it in one tap at checkout.</p>
          <Button size="lg" onClick={() => setEditing({ mode: 'new' })}>
            <Plus /> Add address
          </Button>
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="flex flex-col gap-4 rounded-[20px] bg-muted p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-[20px] font-light tracking-[-0.03em]">{a.label ?? a.name}</span>
                  {a.isDefault && <span className="shrink-0 rounded-full bg-ember px-2.5 py-0.5 text-[12px] font-medium text-graphite">Default</span>}
                </div>
                {busyId === a.id && <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" />}
              </div>
              <address className="flex flex-1 flex-col gap-0.5 text-[14px] not-italic text-graphite">
                {a.label && <span className="font-medium">{a.name}</span>}
                <span>{a.street}</span>
                <span>
                  {a.area}, {a.district}
                </span>
                <span className="text-muted-foreground">{a.division} division</span>
                <span className="mt-1 flex items-center gap-1.5 tabular-nums">
                  <Phone className="size-3.5 stroke-[1.5]" /> {displayPhone(a.phone)}
                </span>
                {a.note && <span className="mt-1 text-[13px] text-muted-foreground">“{a.note}”</span>}
              </address>
              <div className="flex flex-wrap gap-1 border-t border-border pt-3">
                <Button variant="ghost" size="sm" onClick={() => setEditing({ mode: 'edit', address: a })} disabled={busyId === a.id}>
                  <Pencil /> Edit
                </Button>
                {!a.isDefault && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busyId === a.id}
                    onClick={() => run(a.id, () => addressesApi.makeDefault(a.id), `${a.label ?? 'Address'} is now your default`)}
                  >
                    <Star /> Make default
                  </Button>
                )}
                <Button variant="ghost" size="sm" className="ml-auto" disabled={busyId === a.id} onClick={() => setToDelete(a)}>
                  <Trash2 /> Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && <AddressDialog key={editing.mode === 'edit' ? editing.address.id : 'new'} user={user} editing={editing} first={addresses.length === 0} onClose={() => setEditing(null)} />}

      <AlertDialog open={!!toDelete} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {toDelete?.label ?? 'this address'}?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete?.street}, {toDelete?.area}, {toDelete?.district}. Past orders keep their own copy of the address.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => toDelete && run(toDelete.id, () => addressesApi.remove(toDelete.id), 'Address deleted')}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function AddressDialog({ user, editing, first, onClose }: { user: User; editing: Editing; first: boolean; onClose: () => void }) {
  const queryClient = useQueryClient()
  const { data: options } = useCheckoutOptions()
  const existing = editing.mode === 'edit' ? editing.address : null
  const [makeDefault, setMakeDefault] = useState(false)
  const form = useForm<AddressFormValues>({
    resolver: zodResolver(addressFormSchema),
    defaultValues: existing ? formValuesOf(existing) : blankAddress(user),
  })
  const {
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = form

  const onSubmit = async (values: AddressFormValues) => {
    const body = { ...toAddressInput(values), label: values.label || null, ...(makeDefault && { isDefault: true }) }
    try {
      if (existing) await addressesApi.update(existing.id, body)
      else await addressesApi.create(body)
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY })
      toast.success(existing ? 'Address saved' : 'Address added')
      onClose()
    } catch (err) {
      const known = fieldErrors(err).filter((d): d is { field: (typeof ADDRESS_FIELDS)[number]; message: string } =>
        (ADDRESS_FIELDS as readonly string[]).includes(d.field),
      )
      known.forEach((d) => setError(d.field, { message: d.message }))
      if (!known.length) toast.error(errorMessage(err))
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !isSubmitting && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[20px] sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-[23px] font-light tracking-[-0.037em]">{existing ? 'Edit address' : 'New address'}</DialogTitle>
          <DialogDescription>{first ? 'Your first address becomes your default.' : 'Used for delivery at checkout.'}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
          <AddressFields form={form} options={options} withLabel idPrefix="book" />
          {!first && !existing?.isDefault && (
            <label className="flex w-fit cursor-pointer items-center gap-2.5 text-[14px] text-graphite">
              <input type="checkbox" checked={makeDefault} onChange={(e) => setMakeDefault(e.target.checked)} className="size-4 accent-ember" />
              Make this my default address
            </label>
          )}
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />}
              {existing ? 'Save address' : 'Add address'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
