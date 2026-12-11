import type { ReactNode } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import type { AddressFormValues } from '@/lib/address-form'
import type { CheckoutOptions } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

export function Field({
  id,
  label,
  optional,
  error,
  hint,
  children,
  className,
}: {
  id: string
  label: string
  optional?: boolean
  error?: string
  hint?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <Label htmlFor={id}>
        {label} {optional && <span className="font-normal text-muted-foreground">(optional)</span>}
      </Label>
      {children}
      {error ? <p className="text-[13px] text-destructive">{error}</p> : hint && <p className="text-[12px] text-muted-foreground">{hint}</p>}
    </div>
  )
}

/**
 * The address inputs, laid out in two columns. Used at checkout and in the address book.
 * `withLabel` adds the "Home / Office" name field. Ids are prefixed so two forms can share a page.
 */
export function AddressFields({
  form,
  options,
  withLabel = false,
  idPrefix = 'address',
}: {
  form: UseFormReturn<AddressFormValues>
  options: CheckoutOptions | undefined
  withLabel?: boolean
  idPrefix?: string
}) {
  const {
    register,
    control,
    formState: { errors },
  } = form
  const id = (f: string) => `${idPrefix}-${f}`

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {withLabel && (
        <Field id={id('label')} label="Label" optional error={errors.label?.message} hint="e.g. Home, Office" className="sm:col-span-2">
          <Input id={id('label')} placeholder="Home" aria-invalid={!!errors.label} {...register('label')} />
        </Field>
      )}
      <Field id={id('name')} label="Recipient's name" error={errors.name?.message}>
        <Input id={id('name')} autoComplete="name" aria-invalid={!!errors.name} {...register('name')} />
      </Field>
      <Field id={id('phone')} label="Phone" error={errors.phone?.message} hint="The courier calls this number.">
        <Input id={id('phone')} type="tel" autoComplete="tel" aria-invalid={!!errors.phone} {...register('phone')} />
      </Field>
      <Field id={id('district')} label="District" error={errors.district?.message}>
        <Controller
          control={control}
          name="district"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange} disabled={!options}>
              <SelectTrigger id={id('district')} className="w-full" aria-invalid={!!errors.district} onBlur={field.onBlur}>
                <SelectValue placeholder={options ? 'Choose a district' : 'Loading…'} />
              </SelectTrigger>
              <SelectContent position="popper" className="max-h-80">
                {options &&
                  Object.entries(options.divisions).map(([division, districts]) => (
                    <SelectGroup key={division}>
                      <SelectLabel>{division} division</SelectLabel>
                      {districts.map((d) => (
                        <SelectItem key={d} value={d}>
                          {d}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
              </SelectContent>
            </Select>
          )}
        />
      </Field>
      <Field id={id('area')} label="Area or thana" error={errors.area?.message}>
        <Input id={id('area')} placeholder="e.g. Mirpur 10" autoComplete="address-level3" aria-invalid={!!errors.area} {...register('area')} />
      </Field>
      <Field id={id('street')} label="Address" error={errors.street?.message} className="sm:col-span-2">
        <Input
          id={id('street')}
          placeholder="House, road, block or landmark"
          autoComplete="street-address"
          aria-invalid={!!errors.street}
          {...register('street')}
        />
      </Field>
      <Field id={id('note')} label="Note for the courier" optional error={errors.note?.message} className="sm:col-span-2">
        <Textarea id={id('note')} rows={2} placeholder="e.g. Call before coming" aria-invalid={!!errors.note} {...register('note')} />
      </Field>
    </div>
  )
}
