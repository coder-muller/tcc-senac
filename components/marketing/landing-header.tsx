"use client"

import { useState } from "react"
import Link from "next/link"
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { LogoIcon } from "@/components/ui/logo-icon"

import { landingSections, scrollToSection } from "./landing-nav"

/**
 * Fixed, and transparent while the page is at the top: the hero owns the
 * first screen and the bar only grows a surface once content scrolls under it.
 */
export function LandingHeader() {
  const reduce = useReducedMotion()
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(false)
  const [hovered, setHovered] = useState<string | null>(null)

  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > 12)
  })

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 border-b transition-[background-color,border-color,backdrop-filter] duration-200 ease-out-strong",
        scrolled
          ? "border-border/60 bg-background/80 backdrop-blur-xl supports-backdrop-filter:bg-background/70"
          : "border-transparent bg-transparent"
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          onClick={(event) => {
            event.preventDefault()
            window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })
            window.history.replaceState(null, "", "/")
          }}
        >
          <LogoIcon className="size-4" />
          <span className="font-heading text-xs font-semibold tracking-[0.2em] uppercase">
            Moment
          </span>
        </Link>

        <nav
          aria-label="Seções da página"
          className="hidden items-center md:flex"
          onMouseLeave={() => setHovered(null)}
        >
          {landingSections.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              onMouseEnter={() => setHovered(section.id)}
              onFocus={() => setHovered(section.id)}
              onBlur={() => setHovered(null)}
              onClick={(event) => {
                event.preventDefault()
                scrollToSection(section.id, Boolean(reduce))
              }}
              className="relative rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors duration-150 outline-none hover:text-foreground focus-visible:text-foreground"
            >
              {/* One pill slides between links instead of each link lighting
                  its own, so the hover reads as a cursor moving, not a blink. */}
              <AnimatePresence>
                {hovered === section.id ? (
                  <motion.span
                    layoutId="landing-nav-hover"
                    className="absolute inset-0 -z-10 rounded-md bg-muted"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={
                      reduce
                        ? { duration: 0 }
                        : { type: "spring", duration: 0.35, bounce: 0 }
                    }
                  />
                ) : null}
              </AnimatePresence>
              <span className="relative">{section.label}</span>
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground"
            nativeButton={false}
            render={<Link href="/sign-in">Entrar</Link>}
          />
          <Button
            size="sm"
            className="transition-transform duration-150 ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
            nativeButton={false}
            render={<Link href="/sign-in">Começar agora</Link>}
          />
        </div>
      </div>
    </header>
  )
}
