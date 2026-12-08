import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import * as Slot from "@radix-ui/react-slot"

const buttonVariants = cva(
  "vm:inline-flex vm:shrink-0 vm:items-center vm:justify-center vm:gap-2 vm:rounded-md vm:text-sm vm:font-medium vm:whitespace-nowrap vm:transition-all vm:outline-none vm:focus-visible:border-ring vm:focus-visible:ring-[3px] vm:focus-visible:ring-ring/50 vm:disabled:pointer-events-none vm:disabled:opacity-50 vm:aria-invalid:border-destructive vm:aria-invalid:ring-destructive/20 vm:dark:aria-invalid:ring-destructive/40 vm:[&_svg]:pointer-events-none vm:[&_svg]:shrink-0 vm:[&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "vm:bg-primary vm:text-primary-foreground vm:hover:bg-primary/90",
        destructive:
          "vm:bg-destructive vm:text-white vm:hover:bg-destructive/90 vm:focus-visible:ring-destructive/20 vm:dark:bg-destructive/60 vm:dark:focus-visible:ring-destructive/40",
        outline:
          "vm:border vm:bg-background vm:shadow-xs vm:hover:bg-accent vm:hover:text-accent-foreground vm:dark:border-input vm:dark:bg-input/30 vm:dark:hover:bg-input/50",
        secondary:
          "vm:bg-secondary vm:text-secondary-foreground vm:hover:bg-secondary/80",
        ghost:
          "vm:hover:bg-accent vm:hover:text-accent-foreground vm:dark:hover:bg-accent/50",
        link: "vm:text-primary vm:underline-offset-4 vm:hover:underline",
      },
      size: {
        default: "vm:h-9 vm:px-4 vm:py-2 vm:has-[>svg]:px-3",
        xs: "vm:h-6 vm:gap-1 vm:rounded-md vm:px-2 vm:text-xs vm:has-[>svg]:px-1.5 vm:[&_svg:not([class*='size-'])]:size-3",
        sm: "vm:h-8 vm:gap-1.5 vm:rounded-md vm:px-3 vm:has-[>svg]:px-2.5",
        lg: "vm:h-10 vm:rounded-md vm:px-6 vm:has-[>svg]:px-4",
        icon: "vm:size-9",
        "icon-xs": "vm:size-6 vm:rounded-md vm:[&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "vm:size-8",
        "icon-lg": "vm:size-10",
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
