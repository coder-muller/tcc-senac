import { cn } from "@/lib/utils"

import { Reveal } from "./reveal"

type SectionHeadingProps = {
  title: string
  children: React.ReactNode
  className?: string
  align?: "start" | "center"
}

/**
 * Headline over its paragraph, always. One message per section: the title
 * says it, the paragraph says how, and nothing floats off to the side.
 */
export function SectionHeading({
  title,
  children,
  className,
  align = "start",
}: SectionHeadingProps) {
  return (
    <Reveal
      className={cn(
        "flex max-w-2xl flex-col gap-5",
        align === "center" && "mx-auto items-center text-center",
        className
      )}
    >
      <h2 className="text-3xl leading-[1.08] font-semibold tracking-[-0.035em] text-balance sm:text-4xl lg:text-[2.75rem]">
        {title}
      </h2>
      <p className="max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground">
        {children}
      </p>
    </Reveal>
  )
}
