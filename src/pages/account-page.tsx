import { useRef, useState } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Camera, Loader2, LogOut, Package, Trash2 } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { authApi, type ProfileInput } from '@/lib/endpoints'
import { displayPhone, errorMessage, fieldErrors, initials } from '@/lib/format'
import type { User } from '@/lib/types'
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

export function AccountPage() {
  const { status, user } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <Skeleton className="h-96 max-w-2xl" />
  if (status !== 'authenticated' || !user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  // Keyed by update time: the form restarts from the saved profile after each save.
  return <Account key={user.updatedAt} user={user} />
}

function Account({ user }: { user: User }) {
  const { setUser, logout } = useAuth()
  const fileInput = useRef<HTMLInputElement>(null)
  const [avatarBusy, setAvatarBusy] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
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
    <div className="flex w-full max-w-2xl flex-col gap-8">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-[36px] leading-[1.04] font-extralight tracking-[-0.052em] sm:text-[52px] sm:tracking-[-0.056em]">Account</h1>
        <Button variant="outline" onClick={logout}>
          <LogOut /> Log out
        </Button>
      </div>

      <section className="flex flex-col gap-8 rounded-[10px] border border-graphite p-6 sm:p-8">
        <div className="flex items-center gap-5">
          <div className="relative">
            <Avatar className="size-20">
              {user.avatar && <AvatarImage src={user.avatar} alt="" />}
              <AvatarFallback className="text-[20px]">{initials(user.name)}</AvatarFallback>
            </Avatar>
            {avatarBusy && (
              <div className="absolute inset-0 flex items-center justify-center rounded-full bg-white/70">
                <Loader2 className="size-5 animate-spin" />
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-[23px] leading-[1.18] font-light tracking-[-0.037em]">{user.name}</span>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" disabled={avatarBusy} onClick={() => fileInput.current?.click()}>
                <Camera /> {user.avatar ? 'Change photo' : 'Add photo'}
              </Button>
              {user.avatar && (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={avatarBusy}
                  onClick={() => changeAvatar(authApi.removeAvatar, 'Photo removed')}
                >
                  <Trash2 /> Remove
                </Button>
              )}
            </div>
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
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" autoComplete="name" aria-invalid={!!errors.name} {...register('name')} />
            {errors.name && <p className="text-[13px] text-destructive">{errors.name.message}</p>}
          </div>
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
            <Label htmlFor="email">Email (optional)</Label>
            <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register('email')} />
            {errors.email && <p className="text-[13px] text-destructive">{errors.email.message}</p>}
          </div>
          {errors.root && <p className="text-[13px] text-destructive">{errors.root.message}</p>}
          <Button type="submit" size="lg" className="mt-2 self-start" disabled={isSubmitting || !isDirty}>
            {isSubmitting && <Loader2 className="animate-spin" />}
            Save changes
          </Button>
        </form>
      </section>

      <section className="flex items-center gap-4 rounded-[10px] border-[1.5px] border-apricot p-6">
        <Package className="size-6 shrink-0 stroke-[1.5] text-ember" />
        <p className="text-[14px] text-muted-foreground">Your orders will appear here once ordering opens.</p>
      </section>
    </div>
  )
}
