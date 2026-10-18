"use client"

import { useEffect, useRef } from "react"
import {
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type AnimationPlaybackControls,
} from "motion/react"

import { LogoIcon } from "@/components/ui/logo-icon"

import { HourLine } from "./hour-line"
import { easeInOutStrong, easeOutStrong } from "./motion"

const WORDMARK = "MOMENT"

/**
 * Six in the evening: the day the page has been walking through is over, and
 * the footer is night. A deep steel panel inset from the edges, its hour line
 * at 18:00, and the name set as large as the page allows, cut by the bottom
 * edge, so the page ends on the brand and nothing else.
 */
export function LandingFooter() {
  return (
    <footer className="px-2 pt-6 sm:px-4">
      <p className="sr-only">Moment</p>
      <div className="dark relative isolate overflow-hidden rounded-t-[2rem] bg-[oklch(0.13_0.012_250)] pt-20 text-foreground sm:rounded-t-[2.75rem] sm:pt-28">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[24rem] bg-[radial-gradient(ellipse_55%_70%_at_50%_0%,color-mix(in_oklch,var(--brand)_22%,transparent),transparent)]"
        />
        <div className="mx-auto max-w-6xl px-6">
          <HourLine time="18:00" className="mb-16 sm:mb-24" />
        </div>
        <FooterWordmark />
      </div>
    </footer>
  )
}

/**
 * The name in the dark, lit by a lamp. The letters sit dim; where the lamp
 * falls a pool of steel light brings them up to full white. It sweeps across
 * the name once, the first time the footer arrives, and goes out. After that
 * it is the reader's: it comes on under the pointer, trails it on a spring,
 * and fades when the pointer leaves. The letters rise into place one after
 * another as the footer scrolls in.
 */
function FooterWordmark() {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  // The lamp in pixels from the top left of the footer's wordmark band. The
  // target jumps with the pointer; the lamp itself trails it on a spring.
  const targetX = useMotionValue(0)
  const targetY = useMotionValue(120)
  const springX = useSpring(targetX, LAMP_SPRING)
  const springY = useSpring(targetY, LAMP_SPRING)
  // With reduced motion the lamp sits exactly under the pointer, no trail.
  const x = reduce ? targetX : springX
  const y = reduce ? targetY : springY
  // 0 is dark, 1 is fully lit.
  const light = useMotionValue(0)
  // The glow layer reaches 12rem above the band so its light has room to
  // fall off before the hour line; it reads the same lamp, shifted down.
  const glowY = useTransform(y, (value) => value + GLOW_REACH)
  const sweep = useRef<AnimationPlaybackControls[]>([])
  const lamp = useMotionTemplate`radial-gradient(22rem circle at ${x}px ${y}px, black, transparent 70%)`
  const glow = useMotionTemplate`radial-gradient(28rem circle at ${x}px ${glowY}px, color-mix(in oklch, var(--brand) 30%, transparent), transparent 70%)`

  useEffect(() => () => stopSweep(), [])

  function stopSweep() {
    for (const control of sweep.current) {
      control.stop()
    }

    sweep.current = []
  }

  /** The first arrival: the lamp crosses the name once and goes out. */
  function introduce() {
    const band = ref.current

    if (reduce || !band) {
      return
    }

    const width = band.offsetWidth
    const height = band.offsetHeight
    targetY.set(height * 0.55)
    targetX.jump(width * 0.12)
    x.jump(width * 0.12)
    y.jump(height * 0.55)
    sweep.current = [
      animate(targetX, width * 0.88, {
        duration: 2.6,
        ease: easeInOutStrong,
        delay: 0.5,
      }),
      animate(light, [0, 1, 1, 0], {
        duration: 3.4,
        times: [0, 0.18, 0.62, 1],
        ease: easeInOutStrong,
        delay: 0.4,
      }),
    ]
  }

  function aim(event: React.PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    targetX.set(event.clientX - rect.left)
    targetY.set(event.clientY - rect.top)
  }

  function lightUp(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") {
      return
    }

    stopSweep()
    aim(event)

    if (reduce) {
      light.set(1)
      return
    }

    // Coming on, the lamp starts where the pointer is instead of gliding in.
    x.jump(targetX.get())
    y.jump(targetY.get())
    sweep.current = [animate(light, 1, { duration: 0.45, ease: easeOutStrong })]
  }

  function goDark(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") {
      return
    }

    stopSweep()
    sweep.current = reduce
      ? [animate(light, 0, { duration: 0 })]
      : [animate(light, 0, { duration: 0.9, ease: easeInOutStrong })]
  }

  return (
    <motion.div
      ref={ref}
      aria-hidden
      className="relative select-none"
      onPointerEnter={lightUp}
      onPointerMove={(event) => {
        if (event.pointerType === "mouse") {
          aim(event)
        }
      }}
      onPointerLeave={goDark}
      initial={reduce ? false : "hidden"}
      whileInView="visible"
      viewport={{ once: true, amount: 0.4 }}
      onViewportEnter={introduce}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.05 } },
      }}
    >
      <motion.div
        className="pointer-events-none absolute inset-x-0 -top-48 bottom-0 [mask-image:linear-gradient(to_bottom,transparent,black_45%)]"
        style={{ backgroundImage: glow, opacity: light }}
      />
      <WordmarkBand className="text-foreground opacity-15" />
      {/* The same band again in white, shown only where the lamp falls. */}
      <motion.div
        className="pointer-events-none absolute inset-0"
        style={{ maskImage: lamp, WebkitMaskImage: lamp, opacity: light }}
      >
        <WordmarkBand className="text-white" />
      </motion.div>
    </motion.div>
  )
}

/** Heavy enough to trail the pointer, quick enough not to feel late. */
const LAMP_SPRING = { stiffness: 170, damping: 26, mass: 0.6 }

/** How far the glow layer reaches above the wordmark band, in pixels. */
const GLOW_REACH = 192

function WordmarkBand({ className }: { className?: string }) {
  return (
    <motion.div
      className="relative mx-auto max-w-6xl [mask-image:linear-gradient(to_bottom,black_45%,transparent)] px-6"
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.05 } },
      }}
    >
      <Wordmark className={className} />
    </motion.div>
  )
}

function Wordmark({ className }: { className?: string }) {
  return (
    <div
      className={`-mb-[0.14em] flex items-baseline justify-between text-[clamp(4rem,16.5vw,13rem)] leading-[0.8] font-semibold tracking-[-0.03em] ${className}`}
    >
      <motion.span className="flex" variants={rise} transition={riseTransition}>
        <LogoIcon className="size-[0.72em]" />
      </motion.span>
      <span className="flex">
        {Array.from(WORDMARK).map((letter, index) => (
          <motion.span
            key={index}
            className="inline-block"
            variants={rise}
            transition={riseTransition}
          >
            {letter}
          </motion.span>
        ))}
      </span>
    </div>
  )
}

const rise = {
  hidden: { opacity: 0, transform: "translateY(40%)" },
  visible: { opacity: 1, transform: "translateY(0%)" },
}

const riseTransition = { duration: 0.9, ease: easeOutStrong }
