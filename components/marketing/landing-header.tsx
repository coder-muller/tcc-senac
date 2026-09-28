"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { LogoIcon } from "@/components/ui/logo-icon"

import {
  landingSections,
  scrollToSection,
  type LandingSectionId,
} from "./landing-nav"

/**
 * The section crossing the middle of the viewport. An observer, not a scroll
 * handler: it only wakes when a section enters or leaves that band.
 */
function useActiveSection() {
  const [active, setActive] = useState<LandingSectionId | null>(null)

  useEffect(() => {
    const visible = new Set<LandingSectionId>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.id as LandingSectionId

          if (entry.isIntersecting) {
            visible.add(id)
          } else {
            visible.delete(id)
          }
        }

        // Sections are in page order, so the first visible one wins a tie.
        setActive(
          landingSections.find((section) => visible.has(section.id))?.id ?? null
        )
      },
      { rootMargin: "-45% 0px -50% 0px" }
    )

    for (const section of landingSections) {
      const element = document.getElementById(section.id)

      if (element) {
        observer.observe(element)
      }
    }

    return () => observer.disconnect()
  }, [])

  return active
}

/**
 * A pill floating over the page. At the top it spans the content width with
 * no surface, so the hero reads uninterrupted; once the page moves it draws
 * in to a compact capsule and marks the section being read.
 */
export function LandingHeader() {
  const reduce = useReducedMotion()
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(false)
  const active = useActiveSection()

  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > 24)
  })

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-4 sm:pt-4">
      <div
        className={cn(
          "pointer-events-auto mx-auto flex h-13 items-center justify-between gap-4 rounded-full border pr-1.5 pl-4 sm:pl-5",
          "transition-[max-width,background-color,border-color,box-shadow] duration-500 ease-out-strong motion-reduce:transition-none",
          scrolled
            ? "max-w-3xl border-border/70 bg-background/75 shadow-[0_1px_2px_-1px_oklch(0_0_0/0.08),0_12px_32px_-16px_oklch(0_0_0/0.22)] backdrop-blur-xl"
            : "max-w-6xl border-transparent bg-transparent"
        )}
      >
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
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
        >
          {landingSections.map((section) => {
            const current = active === section.id

            return (
              <a
                key={section.id}
                href={`#${section.id}`}
                aria-current={current ? "location" : undefined}
                onClick={(event) => {
                  event.preventDefault()
                  scrollToSection(section.id, Boolean(reduce))
                }}
                className={cn(
                  "relative isolate rounded-full px-3 py-1.5 text-sm transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                  current
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {/* One capsule travels between links as the reader moves down
                    the page, so the change reads as position, not a blink. */}
                {current ? (
                  <motion.span
                    layoutId="landing-nav-current"
                    className="absolute inset-0 -z-10 rounded-full bg-muted"
                    transition={
                      reduce
                        ? { duration: 0 }
                        : { type: "spring", duration: 0.45, bounce: 0 }
                    }
                  />
                ) : null}
                <span className="relative">{section.label}</span>
              </a>
            )
          })}
        </nav>

        <Button
          className="h-9 rounded-full px-4 transition-transform duration-150 ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
          nativeButton={false}
          render={<Link href="/sign-in">Entrar</Link>}
        />
      </div>
    </header>
  )
}
