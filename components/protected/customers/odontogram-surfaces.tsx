"use client"

import { cn } from "@/lib/utils"
import {
  surfaceLabel,
  type ToothArch,
  type ToothSurface,
} from "@/lib/odontogram"

const plusOrderUpper: Array<{
  surface: ToothSurface
  className: string
}> = [
  { surface: "V", className: "col-start-2 row-start-1" },
  { surface: "M", className: "col-start-1 row-start-2" },
  { surface: "O", className: "col-start-2 row-start-2" },
  { surface: "D", className: "col-start-3 row-start-2" },
  { surface: "L", className: "col-start-2 row-start-3" },
]

const plusOrderLower: Array<{
  surface: ToothSurface
  className: string
}> = [
  { surface: "L", className: "col-start-2 row-start-1" },
  { surface: "M", className: "col-start-1 row-start-2" },
  { surface: "O", className: "col-start-2 row-start-2" },
  { surface: "D", className: "col-start-3 row-start-2" },
  { surface: "V", className: "col-start-2 row-start-3" },
]

type OdontogramSurfacesProps = {
  fdi: string
  arch: ToothArch
  markedSurfaces: ToothSurface[]
  selectedSurface: ToothSurface | null
  selected: boolean
  onSelect: (surface: ToothSurface) => void
}

export function OdontogramSurfaces({
  fdi,
  arch,
  markedSurfaces,
  selectedSurface,
  selected,
  onSelect,
}: OdontogramSurfacesProps) {
  const cells = arch === "upper" ? plusOrderUpper : plusOrderLower
  const marked = new Set(markedSurfaces)

  return (
    <div
      role="group"
      aria-label={`Faces do dente ${fdi}`}
      className="grid size-[2.65rem] grid-cols-3 grid-rows-3 place-items-center gap-px"
    >
      {cells.map(({ surface, className }) => {
        const isMarked = marked.has(surface)
        const isActive = selected && selectedSurface === surface

        return (
          <button
            key={surface}
            type="button"
            aria-pressed={isActive}
            aria-label={`${surfaceLabel(surface, fdi)} do dente ${fdi}`}
            className={cn(
              className,
              "size-[0.72rem] rounded-[2px] border transition-colors duration-150",
              isActive
                ? "border-foreground bg-foreground"
                : isMarked
                  ? "border-foreground/40 bg-foreground/25"
                  : "border-foreground/20 bg-background hover:border-foreground/45 hover:bg-muted"
            )}
            onClick={() => onSelect(surface)}
          />
        )
      })}
    </div>
  )
}
