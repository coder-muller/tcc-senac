"use client"

import { useLayoutEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import {
  Calendar03Icon,
  ClipboardPlusIcon,
  Folder01Icon,
  HistoryIcon,
  Invoice02Icon,
} from "@hugeicons/core-free-icons"

import {
  customerSectionHref,
  customerSectionLabels,
  type CustomerSection,
} from "@/lib/customers/sections"
import { cn } from "@/lib/utils"

const sectionIcons: Record<CustomerSection, IconSvgElement> = {
  agenda: Calendar03Icon,
  payments: Invoice02Icon,
  history: HistoryIcon,
  documents: Folder01Icon,
  anamnesis: ClipboardPlusIcon,
}

type CustomerSectionNavProps = {
  customerId: string
  sections: CustomerSection[]
}

type Indicator = { x: number; width: number }

/**
 * Each section is its own page, so this is plain navigation: links, not a
 * tablist. Numbers 1–5 jump between them.
 *
 * The layout keeps this mounted while sections swap underneath, so one ink
 * bar glides from the old link to the new one: a 1px line scaled to the
 * link's width and moved to its edge, transform only.
 */
export function CustomerSectionNav({
  customerId,
  sections,
}: CustomerSectionNavProps) {
  const pathname = usePathname()
  const navRef = useRef<HTMLElement>(null)
  const [indicator, setIndicator] = useState<Indicator | null>(null)
  // The first placement lands without a glide; only a change of section moves.
  const [hasPlaced, setHasPlaced] = useState(false)

  const activeSection = sections.find((section) => {
    const href = customerSectionHref(customerId, section)
    return pathname === href || pathname.startsWith(`${href}/`)
  })

  useLayoutEffect(() => {
    const nav = navRef.current
    if (!nav) return

    function place() {
      const link = nav?.querySelector<HTMLElement>('[aria-current="page"]')
      if (!link) {
        setIndicator(null)
        return
      }
      setIndicator({ x: link.offsetLeft, width: link.offsetWidth })
    }

    place()
    const frame = requestAnimationFrame(() => setHasPlaced(true))

    // Webfonts and the anamnesis link arriving late both shift the links.
    const observer = new ResizeObserver(place)
    observer.observe(nav)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [activeSection, sections.length])

  return (
    <nav
      ref={navRef}
      aria-label="Seções do cliente"
      className="relative -mx-1 flex [scrollbar-width:none] gap-6 overflow-x-auto border-b px-1 [&::-webkit-scrollbar]:hidden"
    >
      {sections.map((section, index) => {
        const isActive = section === activeSection
        const Icon = sectionIcons[section]

        return (
          <Link
            key={section}
            href={customerSectionHref(customerId, section)}
            aria-current={isActive ? "page" : undefined}
            aria-keyshortcuts={String(index + 1)}
            className={cn(
              "group/section inline-flex h-11 shrink-0 items-center gap-2 text-sm transition-colors duration-150 ease-out outline-none focus-visible:text-foreground",
              isActive
                ? "font-medium text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span
              className={cn(
                "flex size-6 items-center justify-center rounded-md transition-colors duration-150 ease-out",
                isActive
                  ? "bg-foreground text-background"
                  : "bg-muted text-muted-foreground group-hover/section:text-foreground"
              )}
            >
              <HugeiconsIcon
                icon={Icon}
                strokeWidth={2}
                aria-hidden
                className="size-3.5"
              />
            </span>
            {customerSectionLabels[section]}
          </Link>
        )
      })}

      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute bottom-0 left-0 h-0.5 w-px origin-left rounded-full bg-foreground",
          hasPlaced &&
            "transition-[transform,opacity] duration-250 ease-(--ease-in-out-strong) motion-reduce:transition-opacity"
        )}
        style={{
          opacity: indicator ? 1 : 0,
          transform: indicator
            ? `translateX(${indicator.x}px) scaleX(${indicator.width})`
            : undefined,
        }}
      />
    </nav>
  )
}
