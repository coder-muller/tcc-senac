import * as React from "react"

/**
 * The Moment mark: seven bars spiralling inward, the shape of event blocks
 * stacked on a calendar grid.
 *
 * It is the original drawing snapped onto a four-track grid - tracks at 0, 45,
 * 90 and 135, every bar 30 wide, every gap 15. The freehand version had gaps
 * drifting between 13 and 15 and put the centre bar 15 units off the column it
 * shares with the tooth above it, which is what made it read slightly crooked.
 * Density is unchanged.
 *
 * It takes the colour of the text around it - ink beside the wordmark, white
 * on a dark avatar - so it never reads as a second accent next to the name.
 */
/** The bars on the 165-unit grid, shared with the Open Graph image. */
export const LOGO_BARS = [
  { x: 0, y: 0, width: 135, height: 30 },
  { x: 90, y: 0, width: 30, height: 75 },
  { x: 135, y: 30, width: 30, height: 135 },
  { x: 0, y: 45, width: 75, height: 30 },
  { x: 0, y: 90, width: 30, height: 75 },
  { x: 90, y: 90, width: 30, height: 75 },
  { x: 0, y: 135, width: 75, height: 30 },
] as const

export type LogoIconProps = React.ComponentPropsWithoutRef<"svg"> & {
  title?: string
  titleId?: string
}

export const LogoIcon = React.forwardRef<SVGSVGElement, LogoIconProps>(
  ({ title, titleId, className, ...props }, ref) => {
    const autoId = React.useId()
    const resolvedTitleId = title ? (titleId ?? autoId) : undefined

    return (
      <svg
        ref={ref}
        viewBox="0 0 165 165"
        fill="currentColor"
        className={className}
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden={title ? undefined : true}
        role={title ? "img" : "presentation"}
        aria-labelledby={title ? resolvedTitleId : undefined}
        {...props}
      >
        {title ? <title id={resolvedTitleId}>{title}</title> : null}

        {LOGO_BARS.map((bar) => (
          <rect key={`${bar.x}-${bar.y}`} rx="5" {...bar} />
        ))}
      </svg>
    )
  }
)

LogoIcon.displayName = "LogoIcon"
