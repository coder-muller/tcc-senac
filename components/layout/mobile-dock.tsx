"use client"
import { useCommandPalette } from "@/components/layout/command-palette"
import { useSidebar } from "@/components/ui/sidebar"
import { HugeiconsIcon } from "@hugeicons/react"
import { Menu09Icon, SearchIcon } from "@hugeicons/core-free-icons"

/**
 * With the header reduced to the organization, this pill is the only way into
 * the menu on a phone — so it floats above the content instead of scrolling
 * away with it, and every content regime pays it bottom clearance.
 */
export function MobileDock() {
  const { setOpenMobile } = useSidebar()
  const { open: openPalette } = useCommandPalette()

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center pb-[max(1rem,env(safe-area-inset-bottom))] md:hidden">
      <div className="pointer-events-auto flex h-13 items-center rounded-full border bg-popover/85 p-1 shadow-lg backdrop-blur-md">
        <button
          type="button"
          onClick={openPalette}
          className="flex h-11 items-center gap-2 rounded-full px-4 text-sm text-muted-foreground transition-[background-color,scale] duration-150 ease-out-strong outline-none focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-[0.97] motion-reduce:transition-[background-color] motion-reduce:active:scale-100"
        >
          <HugeiconsIcon icon={SearchIcon} strokeWidth={2} className="size-4" />
          <span>Buscar</span>
        </button>

        <span aria-hidden className="mx-1 h-5 w-px bg-border" />

        <button
          type="button"
          aria-label="Abrir menu"
          onClick={() => setOpenMobile(true)}
          className="flex size-11 items-center justify-center rounded-full text-foreground transition-[background-color,scale] duration-150 ease-out-strong outline-none focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-[0.97] motion-reduce:transition-[background-color] motion-reduce:active:scale-100"
        >
          <HugeiconsIcon icon={Menu09Icon} strokeWidth={2} className="size-5" />
        </button>
      </div>
    </div>
  )
}
