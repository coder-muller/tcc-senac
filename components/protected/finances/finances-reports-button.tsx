import Link from "next/link"
import { ArrowRightIcon, ChartNoAxesCombinedIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

export function FinancesReportsButton() {
  return (
    <Button
      variant="outline"
      nativeButton={false}
      className="w-full shrink-0 sm:w-auto"
      render={
        <Link href="/reports">
          <ChartNoAxesCombinedIcon data-icon="inline-start" />
          Relatórios
          <ArrowRightIcon data-icon="inline-end" />
        </Link>
      }
    />
  )
}
