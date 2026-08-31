"use client"

import { useRef, type KeyboardEvent } from "react"
import {
  CalendarDaysIcon,
  ClipboardPlusIcon,
  FolderIcon,
  HistoryIcon,
  ReceiptTextIcon,
  type LucideIcon,
} from "lucide-react"

import { customerTabLabels, type CustomerTab } from "@/lib/customers/tabs"
import { cn } from "@/lib/utils"

const customerTabIcons: Record<CustomerTab, LucideIcon> = {
  agenda: CalendarDaysIcon,
  installments: ReceiptTextIcon,
  history: HistoryIcon,
  documents: FolderIcon,
  anamnesis: ClipboardPlusIcon,
}

type CustomerDetailTabsProps = {
  tabs: CustomerTab[]
  value: CustomerTab
  onValueChange: (value: CustomerTab) => void
}

export function CustomerDetailTabs({
  tabs,
  value,
  onValueChange,
}: CustomerDetailTabsProps) {
  const tablistRef = useRef<HTMLDivElement>(null)

  function activateTab(tabValue: CustomerTab) {
    onValueChange(tabValue)
    tablistRef.current
      ?.querySelector<HTMLButtonElement>(`#customer-tab-${tabValue}`)
      ?.focus()
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const currentIndex = tabs.findIndex((tab) => tab === value)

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
    activateTab(nextTab)
  }

  return (
    <div
      ref={tablistRef}
      role="tablist"
      aria-label="Seções do cliente"
      className="-mx-1 flex [scrollbar-width:none] gap-8 overflow-x-auto border-b px-1 [&::-webkit-scrollbar]:hidden"
      onKeyDown={onKeyDown}
    >
      {tabs.map((tab, index) => {
        const isActive = tab === value
        const Icon = customerTabIcons[tab]

        return (
          <button
            key={tab}
            type="button"
            role="tab"
            id={`customer-tab-${tab}`}
            aria-selected={isActive}
            aria-controls={`customer-panel-${tab}`}
            aria-keyshortcuts={String(index + 1)}
            tabIndex={isActive ? 0 : -1}
            className={cn(
              "-mb-px inline-flex shrink-0 items-center gap-1.5 border-b-2 pb-2.5 text-sm transition-colors duration-150 ease-out",
              isActive
                ? "border-foreground font-medium text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
            onClick={() => onValueChange(tab)}
          >
            <Icon aria-hidden className="size-3.5" />
            {customerTabLabels[tab]}
          </button>
        )
      })}
    </div>
  )
}
