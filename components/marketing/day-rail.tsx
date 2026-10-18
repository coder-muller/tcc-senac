"use client"

import { useEffect, useRef } from "react"
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react"

const FIRST_HOUR = 8
const LAST_HOUR = 18
const HOURS = LAST_HOUR - FIRST_HOUR

type Anchor = { y: number; hour: number }

function parseHour(time: string) {
  const [hours = "0", minutes = "0"] = time.split(":")

  return Number(hours) + Number(minutes) / 60
}

function formatHour(hour: number) {
  const total = Math.round(hour * 60)

  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`
}

/**
 * Where each hour sits on the page: the top is eight in the morning, every
 * section's hour line is its own hour, and the last pixel is six in the
 * evening. Measured, not guessed, so a section that grows moves its hour.
 */
function measureAnchors(): Anchor[] {
  const lines = Array.from(
    document.querySelectorAll<HTMLElement>("[data-hour]")
  ).map((element) => ({
    y: element.getBoundingClientRect().top + window.scrollY,
    hour: parseHour(element.dataset.hour ?? ""),
  }))
  // The reading line can only get this far down, so the end of the day sits
  // no lower: a footer line too close to the bottom still reaches 18:00.
  const reach = document.documentElement.scrollHeight - window.innerHeight * 0.6
  const anchors = [{ y: 0, hour: FIRST_HOUR }, ...lines]

  if (anchors[anchors.length - 1]!.hour < LAST_HOUR) {
    anchors.push({ y: reach, hour: LAST_HOUR })
  }

  const end = anchors[anchors.length - 1]!
  end.y = Math.min(end.y, reach)

  return anchors.filter((anchor) => anchor === end || anchor.y < end.y)
}

function hourAt(y: number, anchors: Anchor[]) {
  for (let index = 1; index < anchors.length; index++) {
    const previous = anchors[index - 1]!
    const next = anchors[index]!

    if (y <= next.y) {
      const span = next.y - previous.y || 1

      return (
        previous.hour + ((y - previous.y) / span) * (next.hour - previous.hour)
      )
    }
  }

  return LAST_HOUR
}

/** Paper grain, drawn once as SVG noise and tiled over the whole page. */
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 1 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`

function clamp(value: number) {
  return Math.min(1, Math.max(0, value))
}

/**
 * The page read as a day. A rail on the right edge runs from 08:00 to 18:00
 * and the now line rides it as the reader scrolls: reaching a section is
 * reaching its hour. It only appears once the hero is behind, and only where
 * the margin beside the content has room for it.
 *
 * The same hour lights the page. Morning comes in cool, the steel of the
 * brand falling from the top; midday is plain paper; the late afternoon warms
 * from the bottom edge, and at six the footer is already night.
 */
export function DayRail() {
  const reduce = useReducedMotion()
  const { scrollY } = useScroll()
  const anchors = useRef<Anchor[]>([])
  const label = useRef<HTMLSpanElement>(null)
  const hour = useMotionValue(FIRST_HOUR)
  // The pill follows the hour on a spring so a fast flick still reads as time
  // passing rather than a jump.
  const spring = useSpring(hour, { stiffness: 260, damping: 40 })
  const smooth = reduce ? hour : spring
  const top = useTransform(
    smooth,
    (value) => `${((value - FIRST_HOUR) / HOURS) * 100}%`
  )
  const fill = useTransform(smooth, (value) => (value - FIRST_HOUR) / HOURS)
  const dawn = useTransform(smooth, (value) => clamp((11 - value) / 3))
  const dusk = useTransform(smooth, (value) => clamp((value - 14.5) / 3))
  const opacity = useTransform(scrollY, (y) =>
    typeof window === "undefined"
      ? 0
      : Math.min(1, Math.max(0, (y - window.innerHeight * 0.5) / 200))
  )

  function update(y: number) {
    if (anchors.current.length === 0) {
      return
    }

    hour.set(hourAt(y + window.innerHeight * 0.4, anchors.current))
  }

  useEffect(() => {
    function remeasure() {
      anchors.current = measureAnchors()
      update(window.scrollY)
    }

    remeasure()
    const observer = new ResizeObserver(remeasure)
    observer.observe(document.body)

    return () => observer.disconnect()
    // `update` only reads refs and motion values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useMotionValueEvent(scrollY, "change", update)

  useMotionValueEvent(smooth, "change", (value) => {
    if (label.current) {
      label.current.textContent = formatHour(
        Math.min(LAST_HOUR, Math.max(FIRST_HOUR, value))
      )
    }
  })

  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
        <motion.div
          className="absolute inset-0 bg-[radial-gradient(ellipse_120%_70%_at_50%_0%,var(--day-dawn),transparent)]"
          style={{ opacity: dawn }}
        />
        <motion.div
          className="absolute inset-0 bg-[linear-gradient(to_top,var(--day-dusk),transparent_55%),radial-gradient(ellipse_90%_45%_at_50%_100%,var(--day-dusk-glow),transparent)]"
          style={{ opacity: dusk }}
        />
      </div>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[60] opacity-[0.045] dark:opacity-[0.07]"
        style={{ backgroundImage: GRAIN }}
      />
      <DayRailTrack opacity={opacity} top={top} fill={fill} label={label} />
    </>
  )
}

function DayRailTrack({
  opacity,
  top,
  fill,
  label,
}: {
  opacity: MotionValue<number>
  top: MotionValue<string>
  fill: MotionValue<number>
  label: React.RefObject<HTMLSpanElement | null>
}) {
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed top-1/2 right-5 z-30 hidden h-[52vh] -translate-y-1/2 xl:block"
      style={{ opacity }}
    >
      <div className="relative h-full w-px bg-foreground/10">
        <motion.span
          className="absolute inset-x-0 top-0 h-full origin-top bg-calendar-now/60"
          style={{ scaleY: fill }}
        />
        {Array.from({ length: HOURS + 1 }, (_, index) => (
          <span
            key={index}
            className="absolute right-0 h-px w-1.5 bg-foreground/20"
            style={{ top: `${(index / HOURS) * 100}%` }}
          />
        ))}
        <span className="absolute -top-5 right-0 font-mono text-[10px] text-muted-foreground tabular-nums">
          08
        </span>
        <span className="absolute right-0 -bottom-5 font-mono text-[10px] text-muted-foreground tabular-nums">
          18
        </span>
        <motion.div className="absolute right-0 h-0" style={{ top }}>
          <span className="absolute top-0 right-[-3px] size-[7px] -translate-y-1/2 rounded-full bg-calendar-now" />
          <span
            ref={label}
            className="absolute top-0 right-3 -translate-y-1/2 rounded-full bg-calendar-now px-1.5 py-0.5 font-mono text-[10px] leading-none font-medium text-background tabular-nums"
          >
            08:00
          </span>
        </motion.div>
      </div>
    </motion.div>
  )
}
