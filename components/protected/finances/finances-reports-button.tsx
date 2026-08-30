"use client"

import Link from "next/link"
import { ChartNoAxesCombinedIcon } from "lucide-react"

import { hrefWithPeriod, type DateOnlyRange } from "@/lib/finances/period"
import { Button } from "@/components/ui/button"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"

export function FinancesReportsButton({ from, to }: DateOnlyRange) {
  return (
    <Button
      variant="outline"
      nativeButton={false}
      className="w-full shrink-0 sm:w-auto"
      aria-keyshortcuts="r"
      render={
        <Link href={hrefWithPeriod("/reports", { from, to })}>
          <ChartNoAxesCombinedIcon data-icon="inline-start" />
          Relatórios
          <ShortcutKbd keys={["r"]} data-icon="inline-end" />
        </Link>
      }
    />
  )
}
