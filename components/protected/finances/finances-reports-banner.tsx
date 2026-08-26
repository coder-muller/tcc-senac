import Link from "next/link"
import { ChartNoAxesCombinedIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

export function FinancesReportsBanner() {
  return (
    <Alert className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="flex gap-2.5">
        <ChartNoAxesCombinedIcon />
        <div className="grid gap-0.5">
          <AlertTitle>Visão geral da organização</AlertTitle>
          <AlertDescription>
            Veja indicadores e relatórios além do extrato do mês.
          </AlertDescription>
        </div>
      </div>
      <Button
        nativeButton={false}
        className="w-full shrink-0 sm:w-auto"
        render={<Link href="/reports">Abrir relatórios</Link>}
      />
    </Alert>
  )
}
