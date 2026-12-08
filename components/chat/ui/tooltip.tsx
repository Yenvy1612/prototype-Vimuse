"use client"

import * as React from "react"
import { cn } from "cn"
import * as TooltipPrimitive from "@radix-ui/react-tooltip"

function TooltipProvider({
  delayDuration = 0,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delayDuration={delayDuration}
      {...props}
    />
  )
}

function Tooltip({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Root>) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />
}

function TooltipTrigger({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />
}

function TooltipContent({
  className,
  sideOffset = 0,
  children,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        sideOffset={sideOffset}
        className={cn(
          "vm:z-50 vm:w-fit vm:origin-(--radix-tooltip-content-transform-origin) vm:animate-in vm:rounded-md vm:bg-foreground vm:px-3 vm:py-1.5 vm:text-xs vm:text-balance vm:text-background vm:fade-in-0 vm:zoom-in-95 vm:data-[side=bottom]:slide-in-from-top-2 vm:data-[side=left]:slide-in-from-right-2 vm:data-[side=right]:slide-in-from-left-2 vm:data-[side=top]:slide-in-from-bottom-2 vm:data-[state=closed]:animate-out vm:data-[state=closed]:fade-out-0 vm:data-[state=closed]:zoom-out-95",
          className
        )}
        {...props}
      >
        {children}
        <TooltipPrimitive.Arrow className="vm:z-50 vm:size-2.5 vm:translate-y-[calc(-50%_-_2px)] vm:rotate-45 vm:rounded-[2px] vm:bg-foreground vm:fill-foreground" />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
