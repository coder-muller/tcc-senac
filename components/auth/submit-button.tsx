import type { ComponentProps } from "react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

/** Full-width ink button; the spinner replaces nothing, so width never moves. */
export function SubmitButton({
  pending,
  disabled,
  children,
  className,
  ...props
}: Omit<ComponentProps<typeof Button>, "type"> & { pending?: boolean }) {
  return (
    <Button
      type="submit"
      size="lg"
      className={cn("h-11 w-full", className)}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      {...props}
    >
      {pending ? <Spinner aria-hidden /> : null}
      {children}
    </Button>
  )
}
