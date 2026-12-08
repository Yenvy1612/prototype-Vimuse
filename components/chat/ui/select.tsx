"use client"

import * as React from "react"
import { cn } from "cn"
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from "lucide-react"
import * as SelectPrimitive from "@radix-ui/react-select"

function Select({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Root>) {
  return <SelectPrimitive.Root data-slot="select" {...props} />
}

function SelectGroup({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />
}

function SelectValue({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />
}

function SelectTrigger({
  className,
  size = "default",
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & {
  size?: "sm" | "default"
}) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        "vm:flex vm:w-fit vm:items-center vm:justify-between vm:gap-2 vm:rounded-md vm:border vm:border-input vm:bg-transparent vm:px-3 vm:py-2 vm:text-sm vm:whitespace-nowrap vm:shadow-xs vm:transition-[color,box-shadow] vm:outline-none vm:focus-visible:border-ring vm:focus-visible:ring-[3px] vm:focus-visible:ring-ring/50 vm:disabled:cursor-not-allowed vm:disabled:opacity-50 vm:aria-invalid:border-destructive vm:aria-invalid:ring-destructive/20 vm:data-[placeholder]:text-muted-foreground vm:data-[size=default]:h-9 vm:data-[size=sm]:h-8 vm:*:data-[slot=select-value]:line-clamp-1 vm:*:data-[slot=select-value]:flex vm:*:data-[slot=select-value]:items-center vm:*:data-[slot=select-value]:gap-2 vm:dark:bg-input/30 vm:dark:hover:bg-input/50 vm:dark:aria-invalid:ring-destructive/40 vm:[&_svg]:pointer-events-none vm:[&_svg]:shrink-0 vm:[&_svg:not([class*='size-'])]:size-4 vm:[&_svg:not([class*='text-'])]:text-muted-foreground",
        className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon className="vm:size-4 vm:opacity-50" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
}

function SelectContent({
  className,
  children,
  position = "item-aligned",
  align = "center",
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        className={cn(
          "vm:relative vm:z-50 vm:max-h-(--radix-select-content-available-height) vm:min-w-[8rem] vm:origin-(--radix-select-content-transform-origin) vm:overflow-x-hidden vm:overflow-y-auto vm:rounded-md vm:border vm:bg-popover vm:text-popover-foreground vm:shadow-md vm:data-[side=bottom]:slide-in-from-top-2 vm:data-[side=left]:slide-in-from-right-2 vm:data-[side=right]:slide-in-from-left-2 vm:data-[side=top]:slide-in-from-bottom-2 vm:data-[state=closed]:animate-out vm:data-[state=closed]:fade-out-0 vm:data-[state=closed]:zoom-out-95 vm:data-[state=open]:animate-in vm:data-[state=open]:fade-in-0 vm:data-[state=open]:zoom-in-95",
          position === "popper" &&
            "vm:data-[side=bottom]:translate-y-1 vm:data-[side=left]:-translate-x-1 vm:data-[side=right]:translate-x-1 vm:data-[side=top]:-translate-y-1",
          className
        )}
        position={position}
        align={align}
        {...props}
      >
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          className={cn(
            "vm:p-1",
            position === "popper" &&
              "vm:h-[var(--radix-select-trigger-height)] vm:w-full vm:min-w-[var(--radix-select-trigger-width)] vm:scroll-my-1"
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
}

function SelectLabel({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn("vm:px-2 vm:py-1.5 vm:text-xs vm:text-muted-foreground", className)}
      {...props}
    />
  )
}

function SelectItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "vm:relative vm:flex vm:w-full vm:cursor-default vm:items-center vm:gap-2 vm:rounded-sm vm:py-1.5 vm:pr-8 vm:pl-2 vm:text-sm vm:outline-hidden vm:select-none vm:focus:bg-accent vm:focus:text-accent-foreground vm:data-[disabled]:pointer-events-none vm:data-[disabled]:opacity-50 vm:[&_svg]:pointer-events-none vm:[&_svg]:shrink-0 vm:[&_svg:not([class*='size-'])]:size-4 vm:[&_svg:not([class*='text-'])]:text-muted-foreground vm:*:[span]:last:flex vm:*:[span]:last:items-center vm:*:[span]:last:gap-2",
        className
      )}
      {...props}
    >
      <span
        data-slot="select-item-indicator"
        className="vm:absolute vm:right-2 vm:flex vm:size-3.5 vm:items-center vm:justify-center"
      >
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="vm:size-4" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  )
}

function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("vm:pointer-events-none vm:-mx-1 vm:my-1 vm:h-px vm:bg-border", className)}
      {...props}
    />
  )
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>) {
  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn(
        "vm:flex vm:cursor-default vm:items-center vm:justify-center vm:py-1",
        className
      )}
      {...props}
    >
      <ChevronUpIcon className="vm:size-4" />
    </SelectPrimitive.ScrollUpButton>
  )
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>) {
  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn(
        "vm:flex vm:cursor-default vm:items-center vm:justify-center vm:py-1",
        className
      )}
      {...props}
    >
      <ChevronDownIcon className="vm:size-4" />
    </SelectPrimitive.ScrollDownButton>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
