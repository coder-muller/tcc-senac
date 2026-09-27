import type { Transition } from "motion/react"

/**
 * The same curves the app declares in globals.css, spelled out for Motion,
 * which cannot read a CSS variable. A landing that eases differently from
 * the product it shows would feel like a different product.
 */
export const easeOutStrong = [0.23, 1, 0.32, 1] as const
export const easeInOutStrong = [0.77, 0, 0.175, 1] as const

/** Content settling into place after a scroll: fast start, long soft landing. */
export const revealTransition: Transition = {
  duration: 0.6,
  ease: easeOutStrong,
}

/** A block landing on the grid or a state pill popping in. Short, UI-speed. */
export const landTransition: Transition = {
  duration: 0.32,
  ease: easeOutStrong,
}

/** Something leaving. Exits are always quicker than the entrance. */
export const leaveTransition: Transition = {
  duration: 0.18,
  ease: easeOutStrong,
}
