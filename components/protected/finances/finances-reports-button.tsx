"use client"

import Link from "next/link"
import { ChartNoAxesCombinedIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"

export function FinancesReportsButton() {
  return (
    <Button
      variant="outline"
      nativeButton={false}
      className="w-full shrink-0 sm:w-auto"
      aria-keyshortcuts="r"
      render={
        <Link href="/reports">
          <ChartNoAxesCombinedIcon data-icon="inline-start" />
          Relatórios
          <ShortcutKbd keys={["r"]} data-icon="inline-end" />
        </Link>
      }
    />
  )
}
