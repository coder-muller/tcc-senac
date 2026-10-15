import { cn } from "@/lib/utils"

/**
 * The Moment mark with its bars landing one by one, the way events fill a
 * week. Same geometry as `LogoIcon`, ordered clockwise from the top bar so the
 * spiral draws itself inward.
 */
const bars = [
  { x: 0, y: 0, width: 135, height: 30 },
  { x: 90, y: 0, width: 30, height: 75 },
  { x: 135, y: 30, width: 30, height: 135 },
  { x: 90, y: 90, width: 30, height: 75 },
  { x: 0, y: 135, width: 75, height: 30 },
  { x: 0, y: 90, width: 30, height: 75 },
  { x: 0, y: 45, width: 75, height: 30 },
]

const STAGGER_MS = 60

export function AssemblingMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 165 165"
      fill="currentColor"
      aria-hidden
      className={cn("overflow-visible", className)}
    >
      {bars.map((bar, index) => (
        <rect
          key={`${bar.x}-${bar.y}`}
          {...bar}
          rx="5"
          className="[transform-origin:center] animate-mark-place [transform-box:fill-box] motion-reduce:animate-quiet-fade"
          style={{ animationDelay: `${index * STAGGER_MS}ms` }}
        />
      ))}
    </svg>
  )
}
