"use client"

import { ChevronDownIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

/**
 * A primary action glued to a menu trigger. The halves share one silhouette,
 * so the divider is drawn inset instead of as a border between two shapes.
 */
function SplitButton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="split-button"
      className={cn("isolate inline-flex items-stretch", className)}
      {...props}
    />
  )
}

function SplitButtonAction({
  className,
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <Button
      data-slot="split-button-action"
      className={cn(
        "relative rounded-r-none focus-visible:z-10",
        // The trigger owns the right edge, so keep the label optically centered.
        "pr-3 pl-3",
        className
      )}
      {...props}
    />
  )
}

function SplitButtonTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <DropdownMenuTrigger
      render={
        <Button
          data-slot="split-button-trigger"
          className={cn(
            "relative w-8 rounded-l-none px-0 focus-visible:z-10",
            "before:absolute before:inset-y-1.5 before:left-0 before:w-px before:bg-current/25",
            className
          )}
          {...props}
        >
          {children ?? (
            <ChevronDownIcon className="transition-transform duration-150 ease-out in-data-[popup-open]:rotate-180 motion-reduce:transition-none" />
          )}
        </Button>
      }
    />
  )
}

export { SplitButton, SplitButtonAction, SplitButtonTrigger }
