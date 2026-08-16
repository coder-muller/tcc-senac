"use client"

import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { settingsNav } from "@/components/layout/nav-items"
import { cn } from "@/lib/utils"

const LINK_PADDING_X = 12

function isSettingsPathActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function SettingsSectionNav() {
  const pathname = usePathname()
  const listRef = useRef<HTMLDivElement>(null)
  const pillWasVisible = useRef(false)
  const [indicator, setIndicator] = useState({ left: 0, width: 0 })
  const [indicatorReady, setIndicatorReady] = useState(false)
  const [pill, setPill] = useState({ left: 0, width: 0, opacity: 0 })
  const [pillSlides, setPillSlides] = useState(true)

  const measureIndicator = useCallback(() => {
    const list = listRef.current
    if (!list) return

    const active = list.querySelector<HTMLAnchorElement>(
      "[aria-current='page']"
    )
    if (!active) return

    setIndicator({
      left: active.offsetLeft + LINK_PADDING_X,
      width: Math.max(0, active.offsetWidth - LINK_PADDING_X * 2),
    })
  }, [])

  useLayoutEffect(() => {
    measureIndicator()
    const frame = requestAnimationFrame(() => setIndicatorReady(true))

    return () => cancelAnimationFrame(frame)
  }, [measureIndicator, pathname])

  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return

    const observer = new ResizeObserver(() => measureIndicator())
    observer.observe(list)

    return () => observer.disconnect()
  }, [measureIndicator])

  function showPill(event: PointerEvent<HTMLAnchorElement>) {
    if (event.pointerType !== "mouse") return

    const trigger = event.currentTarget
    setPillSlides(pillWasVisible.current)
    pillWasVisible.current = true
    setPill({
      left: trigger.offsetLeft,
      width: trigger.offsetWidth,
      opacity: 1,
    })
  }

  function hidePill() {
    pillWasVisible.current = false
    setPill((current) => ({ ...current, opacity: 0 }))
  }

  return (
    <nav aria-label="Seções de configurações" className="border-b">
      <div
        ref={listRef}
        className="relative -mb-px flex flex-nowrap"
        onPointerLeave={hidePill}
      >
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute top-1/2 h-7 rounded-md bg-muted duration-150 ease-out-strong motion-reduce:transition-none",
            pillSlides
              ? "transition-[transform,width,opacity]"
              : "transition-opacity"
          )}
          style={{
            width: pill.width,
            opacity: pill.opacity,
            transform: `translateX(${pill.left}px) translateY(-50%)`,
          }}
        />
        {settingsNav.map((item) => {
          const isActive = isSettingsPathActive(pathname, item.href)

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              onPointerEnter={showPill}
              className={cn(
                "relative z-10 inline-flex h-10 shrink-0 items-center rounded-md px-3 text-sm duration-150 ease-out-strong motion-reduce:transition-none",
                "transition-[color] focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
                isActive
                  ? "font-medium text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.title}
            </Link>
          )
        })}
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute bottom-0 h-0.5 rounded-full bg-foreground ease-out-strong motion-reduce:transition-none",
            indicatorReady
              ? "transition-[transform,width] duration-200"
              : "transition-none"
          )}
          style={{
            width: indicator.width,
            transform: `translateX(${indicator.left}px)`,
          }}
        />
      </div>
    </nav>
  )
}
