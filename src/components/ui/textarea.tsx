import * as React from "react"
import { cn } from "cn"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-20 w-full rounded-[20px] border border-input bg-transparent px-5 py-3 text-[14px] tracking-[-0.019em] transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-apricot focus-visible:ring-3 focus-visible:ring-apricot/30 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/15",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
