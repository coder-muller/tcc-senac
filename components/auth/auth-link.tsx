import type { ComponentProps } from "react"
import Link from "next/link"

import { cn } from "@/lib/utils"

/** Quiet inline link: ink text, underline on hover, steel focus ring. */
export function AuthLink({ className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn(
        "rounded-sm font-medium text-foreground underline-offset-4 outline-none hover:text-brand hover:underline focus-visible:ring-2 focus-visible:ring-ring/50",
        className
      )}
      {...props}
    />
  )
}
