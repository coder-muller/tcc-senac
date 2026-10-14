"use client"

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

/**
 * Each section is its own page, so this is plain navigation: links with the
 * current one underlined, not a tablist. Numbers 1–5 jump between them.
 */
export function CustomerSectionNav({
  customerId,
  sections,
}: CustomerSectionNavProps) {
  const pathname = usePathname()

  return (
    <nav
      aria-label="Seções do cliente"
      className="-mx-1 flex [scrollbar-width:none] gap-6 overflow-x-auto border-b px-1 [&::-webkit-scrollbar]:hidden"
    >
      {sections.map((section, index) => {
        const href = customerSectionHref(customerId, section)
        const isActive = pathname === href || pathname.startsWith(`${href}/`)
        const Icon = sectionIcons[section]

        return (
          <Link
            key={section}
            href={href}
            aria-current={isActive ? "page" : undefined}
            aria-keyshortcuts={String(index + 1)}
            className={cn(
              "-mb-px inline-flex h-10 shrink-0 items-center gap-2 border-b-2 text-sm transition-colors duration-150 ease-out outline-none focus-visible:text-foreground",
              isActive
                ? "border-foreground font-medium text-foreground"
                : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
            )}
          >
            <HugeiconsIcon
              icon={Icon}
              strokeWidth={2}
              aria-hidden
              className="size-4"
            />
            {customerSectionLabels[section]}
          </Link>
        )
      })}
    </nav>
  )
}
