import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

// design.md: pill buttons. Filled Ember Orange for the main action (Tangerine on hover),
// a 1px graphite outline for secondary actions. No shadows.
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent text-[14px] font-medium tracking-[-0.019em] whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-3 focus-visible:ring-apricot/50 disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-ember text-graphite hover:bg-tangerine",
        outline: "border-graphite bg-transparent text-graphite hover:bg-graphite hover:text-white aria-expanded:bg-muted",
        secondary: "bg-white text-graphite hover:bg-mist",
        ghost: "text-graphite hover:bg-muted aria-expanded:bg-muted",
        destructive: "text-destructive hover:bg-destructive/10",
        link: "rounded-none px-0 text-graphite underline decoration-apricot decoration-[1.5px] underline-offset-4 hover:decoration-ember",
      },
      size: {
        default: "h-10 gap-2 px-6",
        xs: "h-7 gap-1 px-3 text-[12px] [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 px-4 text-[13px] [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-12 gap-2 px-10",
        icon: "size-10",
        "icon-xs": "size-7 [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-8",
        "icon-lg": "size-11 [&_svg:not([class*='size-'])]:size-5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
