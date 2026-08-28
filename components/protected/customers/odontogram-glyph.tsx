import { cn } from "@/lib/utils"
import { toothKind, type ToothArch, type ToothKind } from "@/lib/odontogram"

const viewBox = "0 0 32 52"

const crowns: Record<ToothKind, string> = {
  incisor:
    "M12 22.5h8c.4 2 .3 6.5-.2 11.4-.3 3.2-2 6-4 6.9-2-.9-3.7-3.7-4-6.9-.5-4.9-.6-9.4-.2-11.4Z",
  canine: "M12.2 21.8h7.6L16 49.5Z",
  premolar:
    "M9.5 22.4h13c.5 1.5.7 3.4.5 5.8-.4 4.6-1 9.4-1.4 12.4-.4 2.6-2.1 5-5 5.9-2.9-.9-4.6-3.3-5-5.9-.4-3-1-7.8-1.4-12.4-.2-2.4 0-4.3.5-5.8Z",
  molar:
    "M6.8 22.6h18.4c.7 1.6.9 3.6.6 6.4-.6 5-1.4 10-1.8 13.2-.4 3-2.5 5.4-5.8 6.2h-3.4c-3.3-.8-5.4-3.2-5.8-6.2-.4-3.2-1.2-8.2-1.8-13.2-.3-2.8-.1-4.8.6-6.4Z",
}

const roots: Record<ToothKind, string[]> = {
  incisor: [
    "M14.6 4c.15 6.8.3 13.4.4 18.5h2c.1-5.1.25-11.7.4-18.5C17.2 2.4 16.5 1.8 16 1.8s-1.2.6-1.4 2.2Z",
  ],
  canine: [
    "M15.2 2.4c.15 7.4.28 14 .38 19.4h.84c.1-5.4.23-12 .38-19.4C16.6 1.2 16.2.8 16 .8s-.6.4-.8 1.6Z",
  ],
  premolar: [
    "M11.2 22.2c-.15-6.4-.4-13.2-.5-16.6C10.6 3.8 12.2 3 13.4 4.6c.4.6.6 2.8.8 6.4.15 3.4.2 7.4.25 11.2Z",
    "M18.4 22.2c.05-3.8.1-7.8.25-11.2.2-3.6.4-5.8.8-6.4C20.8 3 22.4 3.8 22.3 5.6c-.1 3.4-.35 10.2-.5 16.6Z",
  ],
  molar: [
    "M8.6 22.4c-.2-6.2-.5-13-.6-16.4C7.9 4.2 9.4 3.2 10.6 4.8c.5.7.7 3 .85 6.6.2 3.6.25 7.4.3 11Z",
    "M14.7 22.4c0-5.4.05-11.2.15-15.4.1-2.2.6-3.6 1.15-3.6s1.05 1.4 1.15 3.6c.1 4.2.15 10 .15 15.4Z",
    "M21.3 22.4c.05-3.6.1-7.4.3-11 .15-3.6.35-5.9.85-6.6C23.6 3.2 25.1 4.2 25 6c-.1 3.4-.4 10.2-.6 16.4Z",
  ],
}

type OdontogramGlyphProps = {
  fdi: string
  arch: ToothArch
  marked?: boolean
  selected?: boolean
  className?: string
}

export function OdontogramGlyph({
  fdi,
  arch,
  marked = false,
  selected = false,
  className,
}: OdontogramGlyphProps) {
  const kind = toothKind(fdi)
  const rootPaths = roots[kind]

  return (
    <svg
      viewBox={viewBox}
      aria-hidden
      className={cn("h-11 w-7 overflow-visible", className)}
    >
      <g
        transform={arch === "lower" ? "translate(0 52) scale(1 -1)" : undefined}
      >
        {rootPaths.map((d) => (
          <path
            key={d}
            d={d}
            className={cn(
              "fill-muted-foreground/20 stroke-foreground/20",
              selected && "stroke-foreground/45",
              marked && "fill-muted-foreground/30"
            )}
            strokeWidth="0.85"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
        <path
          d={crowns[kind]}
          className={cn(
            "fill-muted stroke-foreground/25",
            marked && "fill-foreground/16 stroke-foreground/35",
            selected && "fill-foreground/22 stroke-foreground/55"
          )}
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  )
}
