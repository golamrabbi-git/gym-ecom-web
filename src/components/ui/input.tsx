import * as React from "react"
import { cn } from "cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-[30px] border border-input bg-transparent px-5 py-2 text-[14px] tracking-[-0.019em] transition-colors file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-apricot focus-visible:ring-3 focus-visible:ring-apricot/30 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/15",
        className
      )}
      {...props}
    />
  )
}

export { Input }
