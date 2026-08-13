"use client"

import { useRef, type KeyboardEvent } from "react"

import {
  customerTabLabels,
  customerTabs,
  isEnabledCustomerTab,
  type EnabledCustomerTab,
} from "@/lib/customers/tabs"
import { cn } from "@/lib/utils"

type CustomerDetailTabsProps = {
  value: EnabledCustomerTab
  onValueChange: (value: EnabledCustomerTab) => void
}

const enabledTabs = customerTabs.filter(isEnabledCustomerTab)

export function CustomerDetailTabs({
  value,
  onValueChange,
}: CustomerDetailTabsProps) {
  const tablistRef = useRef<HTMLDivElement>(null)

  function activateTab(tabValue: EnabledCustomerTab) {
    onValueChange(tabValue)
    tablistRef.current
      ?.querySelector<HTMLButtonElement>(`#customer-tab-${tabValue}`)
      ?.focus()
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const currentIndex = enabledTabs.findIndex((tab) => tab === value)

    if (currentIndex < 0) return

    const lastIndex = enabledTabs.length - 1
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

    const nextTab = enabledTabs[nextIndex]

    if (!nextTab) return

    event.preventDefault()
    activateTab(nextTab)
  }

  return (
    <div
      ref={tablistRef}
      role="tablist"
      aria-label="Seções do cliente"
      className="-mx-1 flex [scrollbar-width:none] gap-6 overflow-x-auto border-b px-1 [&::-webkit-scrollbar]:hidden"
      onKeyDown={onKeyDown}
    >
      {customerTabs.map((tab) => {
        const isEnabled = isEnabledCustomerTab(tab)
        const isActive = isEnabled && tab === value

        if (!isEnabled) {
          return (
            <span
              key={tab}
              title="Em breve"
              className="shrink-0 cursor-not-allowed border-b-2 border-transparent pb-2.5 text-sm text-muted-foreground/50"
            >
              {customerTabLabels[tab]}
            </span>
          )
        }

        return (
          <button
            key={tab}
            type="button"
            role="tab"
            id={`customer-tab-${tab}`}
            aria-selected={isActive}
            aria-controls={`customer-panel-${tab}`}
            tabIndex={isActive ? 0 : -1}
            className={cn(
              "-mb-px shrink-0 border-b-2 pb-2.5 text-sm transition-colors duration-150 ease-out",
              isActive
                ? "border-foreground font-medium text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
            onClick={() => onValueChange(tab)}
          >
            {customerTabLabels[tab]}
          </button>
        )
      })}
    </div>
  )
}
