import { useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ArrowUpRight, Camera, Loader2, LogOut, Package, ShoppingBag, Store, Trash2 } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { useCart } from '@/lib/cart-context'
import { authApi, type ProfileInput } from '@/lib/endpoints'
import { displayPhone, errorMessage, fieldErrors, initials } from '@/lib/format'
import type { User } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_AVATAR_MB = 2

const schema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(50, 'At most 50 characters'),
  phone: z
    .string()
    .trim()
    .min(1, 'Enter your phone number')
    .regex(/^\+?[\d\s-]{8,20}$/, 'Enter a valid phone number, e.g. 01712345678'),
  email: z.union([z.literal(''), z.email('Enter a valid email or leave it empty')]),
})
type FormValues = z.infer<typeof schema>
const FIELDS = ['name', 'phone', 'email'] as const

const memberSince = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

export function AccountPage() {
  const { status, user } = useAuth()
  const location = useLocation()
  if (status === 'loading') {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-56 rounded-[20px]" />
        <Skeleton className="h-96 rounded-[20px]" />
      </div>
    )
  }
  if (status !== 'authenticated' || !user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  // Keyed by update time: the form restarts from the saved profile after each save.
  return <Account key={user.updatedAt} user={user} />
}

function Account({ user }: { user: User }) {
  const { setUser, logout } = useAuth()
  const { count } = useCart()
  const fileInput = useRef<HTMLInputElement>(null)
  const [avatarBusy, setAvatarBusy] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: user.name, phone: displayPhone(user.phone), email: user.email ?? '' },
  })

  const onSubmit = async (values: FormValues) => {
    const body: ProfileInput = {}
    if (values.name !== user.name) body.name = values.name
    if (values.phone !== displayPhone(user.phone)) body.phone = values.phone
    if (values.email !== (user.email ?? '')) body.email = values.email || null
    if (!Object.keys(body).length) return
    try {
      setUser((await authApi.updateMe(body)).user)
      toast.success('Your details are saved')
    } catch (err) {
      const known = fieldErrors(err).filter((d): d is { field: (typeof FIELDS)[number]; message: string } =>
        (FIELDS as readonly string[]).includes(d.field),
      )
      known.forEach((d) => setError(d.field, { message: d.message }))
      if (!known.length) setError('root', { message: errorMessage(err) })
    }
  }

  const changeAvatar = async (action: () => Promise<{ user: User }>, success: string) => {
    setAvatarBusy(true)
    try {
      setUser((await action()).user)
      toast.success(success)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setAvatarBusy(false)
    }
  }

  const pickAvatar = (file: File | undefined) => {
    if (!file) return
    if (!IMAGE_TYPES.includes(file.type)) return toast.error('Choose a JPG, PNG or WebP image')
    if (file.size > MAX_AVATAR_MB * 1024 * 1024) return toast.error(`The photo must be ${MAX_AVATAR_MB} MB or smaller`)
    void changeAvatar(() => authApi.uploadAvatar(file), 'Photo updated')
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Profile panel */}
      <section className="relative flex flex-col gap-6 overflow-hidden rounded-[20px] bg-muted p-6 sm:flex-row sm:items-center sm:p-10">
        <div className="relative w-fit shrink-0">
          <Avatar className="size-24 border-4 border-white sm:size-28">
            {user.avatar && <AvatarImage src={user.avatar} alt="" />}
            <AvatarFallback className="bg-ember text-[32px] font-light text-graphite">{initials(user.name)}</AvatarFallback>
          </Avatar>
          {avatarBusy && (
            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-white/70">
              <Loader2 className="size-5 animate-spin" />
            </div>
          )}
          <button
            type="button"
            disabled={avatarBusy}
            onClick={() => fileInput.current?.click()}
            aria-label={user.avatar ? 'Change photo' : 'Add photo'}
            className="absolute right-0 bottom-0 flex size-9 items-center justify-center rounded-full border-2 border-white bg-graphite text-white transition-colors hover:bg-ember hover:text-graphite disabled:opacity-50"
          >
            <Camera className="size-4 stroke-[1.5]" />
          </button>
          <input
            ref={fileInput}
            type="file"
            accept={IMAGE_TYPES.join(',')}
            className="hidden"
            onChange={(e) => {
              pickAvatar(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="text-[13px] text-muted-foreground">Member since {memberSince(user.createdAt)}</span>
          <h1 className="truncate text-[36px] leading-[1.04] font-extralight tracking-[-0.052em] sm:text-[52px] sm:tracking-[-0.056em]">
            {user.name}
          </h1>
          <div className="flex flex-wrap gap-2 pt-1">
            <span className="rounded-full bg-white px-3.5 py-1.5 text-[13px] text-graphite tabular-nums">{displayPhone(user.phone)}</span>
            {user.email && <span className="truncate rounded-full bg-white px-3.5 py-1.5 text-[13px] text-graphite">{user.email}</span>}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 sm:flex-col sm:items-end">
          <Button variant="outline" onClick={logout}>
            <LogOut /> Log out
          </Button>
          {user.avatar && (
            <Button variant="ghost" size="sm" disabled={avatarBusy} onClick={() => changeAvatar(authApi.removeAvatar, 'Photo removed')}>
              <Trash2 /> Remove photo
            </Button>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Personal details */}
        <section className="flex flex-col gap-6 rounded-[20px] border border-border p-6 sm:p-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-[23px] leading-[1.18] font-light tracking-[-0.037em]">Personal details</h2>
            <p className="text-[14px] text-muted-foreground">Used for your account and delivery updates.</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" autoComplete="name" aria-invalid={!!errors.name} {...register('name')} />
              {errors.name && <p className="text-[13px] text-destructive">{errors.name.message}</p>}
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" type="tel" autoComplete="tel" aria-invalid={!!errors.phone} {...register('phone')} />
                {errors.phone ? (
                  <p className="text-[13px] text-destructive">{errors.phone.message}</p>
                ) : (
                  <p className="text-[12px] text-muted-foreground">You log in with this number.</p>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="email">
                  Email <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register('email')} />
                {errors.email && <p className="text-[13px] text-destructive">{errors.email.message}</p>}
              </div>
            </div>
            {errors.root && <p className="text-[13px] text-destructive">{errors.root.message}</p>}
            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-5">
              <Button type="submit" size="lg" disabled={isSubmitting || !isDirty}>
                {isSubmitting && <Loader2 className="animate-spin" />}
                Save changes
              </Button>
              {isDirty && (
                <Button type="button" variant="ghost" size="lg" onClick={() => reset()} disabled={isSubmitting}>
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </section>

        {/* Shortcuts */}
        <aside className="flex flex-col gap-3">
          <Shortcut
            to="/cart"
            icon={<ShoppingBag className="size-5 stroke-[1.5]" />}
            title="Your cart"
            note={count === 0 ? 'Empty' : `${count} ${count === 1 ? 'item' : 'items'}`}
          />
          <Shortcut icon={<Package className="size-5 stroke-[1.5]" />} title="Orders" note="Your orders will appear here once ordering opens." soon />
          <Shortcut to="/products" icon={<Store className="size-5 stroke-[1.5]" />} title="Continue shopping" note="Protein, creatine and more" />
        </aside>
      </div>
    </div>
  )
}

function Shortcut({ to, icon, title, note, soon }: { to?: string; icon: ReactNode; title: string; note: string; soon?: boolean }) {
  const body = (
    <>
      <span
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-graphite transition-colors duration-300',
          to && 'group-hover:bg-ember',
        )}
      >
        {icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-2 text-[16px] font-medium tracking-[-0.022em] text-inkwell">
          {title}
          {soon && <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-muted-foreground">Soon</span>}
        </span>
        <span className="text-[13px] text-muted-foreground">{note}</span>
      </span>
      {to && (
        <ArrowUpRight className="size-4 shrink-0 stroke-[1.5] text-muted-foreground transition-all duration-300 group-hover:rotate-45 group-hover:text-graphite" />
      )}
    </>
  )
  const base = 'group flex items-center gap-4 rounded-[20px] bg-muted p-4'
  return to ? (
    <Link to={to} className={cn(base, 'transition-colors duration-300 hover:bg-accent')}>
      {body}
    </Link>
  ) : (
    <div className={cn(base, 'opacity-80')}>{body}</div>
  )
}
