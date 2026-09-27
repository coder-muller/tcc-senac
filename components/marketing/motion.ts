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

/**
 * Props for a piece that pops into a mock: a menu, a pill, a badge. Never
 * from nothing, so it starts at a visible size and only grows the last bit.
 * With reduced motion the piece is simply there.
 */
export function popIn(reduce: boolean | null, delay = 0) {
  return {
    initial: reduce ? false : { opacity: 0, transform: "scale(0.96)" },
    animate: { opacity: 1, transform: "scale(1)" },
    exit: {
      opacity: 0,
      transform: "scale(0.98)",
      transition: leaveTransition,
    },
    transition: { ...landTransition, delay },
  } as const
}

/** Props for a row sliding up into a list. */
export function riseIn(reduce: boolean | null, delay = 0) {
  return {
    initial: reduce ? false : { opacity: 0, transform: "translateY(8px)" },
    animate: { opacity: 1, transform: "translateY(0px)" },
    exit: {
      opacity: 0,
      transform: "translateY(4px)",
      transition: leaveTransition,
    },
    transition: { ...landTransition, delay },
  } as const
}
