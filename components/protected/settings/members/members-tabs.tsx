"use client"

import { useRef, type KeyboardEvent } from "react"

import { cn } from "@/lib/utils"

export type MembersTab = "members" | "invitations"

type MembersTabsProps = {
  value: MembersTab
  onValueChange: (value: MembersTab) => void
  invitationCount?: number
}

const tabs: { value: MembersTab; label: string }[] = [
  { value: "members", label: "Membros" },
  { value: "invitations", label: "Convites pendentes" },
]

export function MembersTabs({
  value,
  onValueChange,
  invitationCount,
}: MembersTabsProps) {
  const tablistRef = useRef<HTMLDivElement>(null)

  function activateTab(tabValue: MembersTab) {
    onValueChange(tabValue)
    tablistRef.current
      ?.querySelector<HTMLButtonElement>(`#members-tab-${tabValue}`)
      ?.focus()
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const currentIndex = tabs.findIndex((tab) => tab.value === value)

    if (currentIndex < 0) return

    const lastIndex = tabs.length - 1
    let nextIndex = currentIndex

    if (event.key === "ArrowRight") {
      nextIndex = currentIndex === lastIndex ? 0 : currentIndex + 1
    } else if (event.key === "ArrowLeft") {
      nextIndex = currentIndex === 0 ? lastIndex : currentIndex - 1
    } else if (event.key === "Home") {
      nextIndex = 0
    } else if (event.key === "End") {
      nextIndex = lastIndex
    } else {
      return
    }

    const nextTab = tabs[nextIndex]

    if (!nextTab) return

    event.preventDefault()
    activateTab(nextTab.value)
  }

  return (
    <div
      ref={tablistRef}
      role="tablist"
      aria-label="Listas da organização"
      className="flex gap-6 border-b"
      onKeyDown={onKeyDown}
    >
      {tabs.map((tab) => {
        const isActive = tab.value === value
        const count =
          tab.value === "invitations" && invitationCount
            ? invitationCount
            : null

        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            id={`members-tab-${tab.value}`}
            aria-selected={isActive}
            aria-controls={`members-panel-${tab.value}`}
            tabIndex={isActive ? 0 : -1}
            className={cn(
              "-mb-px border-b-2 pb-2.5 text-sm transition-colors duration-150",
              isActive
                ? "border-foreground font-medium text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
            onClick={() => onValueChange(tab.value)}
          >
            {tab.label}
            {count ? (
              <span className="ml-1.5 text-muted-foreground tabular-nums">
                {count}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
