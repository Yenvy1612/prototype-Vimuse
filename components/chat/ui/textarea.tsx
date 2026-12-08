import * as React from "react"
import { cn } from "cn"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "vm:flex vm:field-sizing-content vm:min-h-16 vm:w-full vm:rounded-md vm:border vm:border-input vm:bg-transparent vm:px-3 vm:py-2 vm:text-base vm:shadow-xs vm:transition-[color,box-shadow] vm:outline-none vm:placeholder:text-muted-foreground vm:focus-visible:border-ring vm:focus-visible:ring-[3px] vm:focus-visible:ring-ring/50 vm:disabled:cursor-not-allowed vm:disabled:opacity-50 vm:aria-invalid:border-destructive vm:aria-invalid:ring-destructive/20 vm:md:text-sm vm:dark:bg-input/30 vm:dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
