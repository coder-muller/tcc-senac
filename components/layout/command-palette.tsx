"use client"

import * as React from "react"
import dynamic from "next/dynamic"

import { Kbd } from "@/components/ui/kbd"
import { useHotkey } from "@/hooks/use-hotkey"
import { cn } from "@/lib/utils"
import { HugeiconsIcon } from "@hugeicons/react"
import { SearchIcon } from "@hugeicons/core-free-icons"

// cmdk and the whole result tree only matter once the palette is opened, so
// they stay out of the shell's first load.
const loadCommandPaletteDialog = () =>
  import("@/components/layout/command-palette-dialog")

const CommandPaletteDialog = dynamic(loadCommandPaletteDialog, { ssr: false })

type CommandPaletteContextValue = { open: () => void }

const CommandPaletteContext =
  React.createContext<CommandPaletteContextValue | null>(null)

export function useCommandPalette() {
  const context = React.useContext(CommandPaletteContext)

  if (!context) {
    throw new Error(
      "useCommandPalette precisa de um CommandPaletteProvider acima."
    )
  }

  return context
}

export function CommandPaletteProvider({
  isPlatformAdmin,
  children,
}: {
  isPlatformAdmin: boolean
  children: React.ReactNode
}) {
  const [isOpen, setIsOpen] = React.useState(false)
  // Mounted on the first open and kept, so closing keeps its exit animation
  // and reopening does not fetch the chunk again.
  const [hasOpened, setHasOpened] = React.useState(false)

  const open = React.useCallback(() => {
    setHasOpened(true)
    setIsOpen(true)
  }, [])
  const value = React.useMemo(() => ({ open }), [open])

  // Fetched once the shell is idle, so a search typed right after the shortcut
  // reaches the input instead of waiting on the chunk.
  React.useEffect(() => {
    const preload = () => void loadCommandPaletteDialog()

    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(preload)

      return () => window.cancelIdleCallback(id)
    }

    const timeout = setTimeout(preload, 2_000)

    return () => clearTimeout(timeout)
  }, [])

  useHotkey({ key: "f", handler: open })
  // The chord is expected to work from inside a field, the way it does in
  // every other app that has one; the bare `F` stays typing-guarded.
  useHotkey({
    key: "k",
    mod: true,
    ignoreWhenTyping: false,
    handler: open,
  })

  return (
    <CommandPaletteContext.Provider value={value}>
      {children}

      {hasOpened ? (
        <CommandPaletteDialog
          isOpen={isOpen}
          onOpenChange={setIsOpen}
          isPlatformAdmin={isPlatformAdmin}
        />
      ) : null}
    </CommandPaletteContext.Provider>
  )
}

export function CommandPaletteTrigger({ className }: { className?: string }) {
  const { open } = useCommandPalette()

  return (
    <button
      type="button"
      onClick={open}
      className={cn(
        "flex h-9 w-full items-center gap-2 rounded-md border bg-input/20 px-2.5 text-left text-sm text-muted-foreground transition-colors duration-150 outline-none hover:bg-input/40 focus-visible:ring-2 focus-visible:ring-sidebar-ring",
        className
      )}
    >
      <HugeiconsIcon
        icon={SearchIcon}
        strokeWidth={2}
        className="size-4 shrink-0"
      />
      <span className="flex-1">Buscar</span>
      {/* A phone has no F to press. */}
      <Kbd className="max-md:hidden">F</Kbd>
    </button>
  )
}
