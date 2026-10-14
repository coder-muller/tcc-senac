"use client"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowDown01Icon } from "@hugeicons/core-free-icons"

/**
 * A primary action glued to a menu trigger, built for the default (primary)
 * button variant.
 *
 * Two adjacent `Button`s would read as two controls: `bg-clip-padding` lets the
 * surface behind them show through the transparent borders as a seam, and each
 * half would light up on its own hover. So the halves drop the border on the
 * joining edge, draw the divider as an inset hairline, and swap the variant's
 * background hover for a `currentColor` overlay driven by the wrapper — one
 * shape that highlights as a whole and only splits under an actual press.
 */
function SplitButton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="split-button"
      className={cn(
        "group/split-button isolate inline-flex items-stretch rounded-md",
        // Pressing either half moves the whole shape, so it never splits apart.
        "transition-transform duration-75 ease-out has-[:active]:translate-y-px motion-reduce:transition-none",
        className
      )}
      {...props}
    />
  )
}

/**
 * `currentColor` is the button's own foreground, so the overlay darkens a light
 * button and lightens a dark one — the same direction the variant's hover took,
 * in both themes.
 */
const splitButtonSurface =
  "relative overflow-hidden hover:bg-primary! after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:bg-current after:opacity-0 after:transition-opacity after:duration-150 group-hover/split-button:after:opacity-[0.13] active:after:opacity-[0.22] motion-reduce:after:transition-none"

function SplitButtonAction({
  className,
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <Button
      data-slot="split-button-action"
      className={cn(
        splitButtonSurface,
        "rounded-r-none border-r-0 px-3 focus-visible:z-10",
        // The wrapper owns the press movement.
        "active:translate-y-0!",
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
            splitButtonSurface,
            "w-8 rounded-l-none border-l-0 px-0 focus-visible:z-10",
            "before:absolute before:inset-y-2 before:left-0 before:z-10 before:w-px before:bg-current/20",
            className
          )}
          {...props}
        >
          {children ?? (
            <HugeiconsIcon
              icon={ArrowDown01Icon}
              strokeWidth={2}
              className="size-3.5 opacity-80 transition-transform duration-150 ease-out in-data-[popup-open]:rotate-180 motion-reduce:transition-none"
            />
          )}
        </Button>
      }
    />
  )
}

export { SplitButton, SplitButtonAction, SplitButtonTrigger }
