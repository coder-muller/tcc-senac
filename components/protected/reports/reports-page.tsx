import type { CSSProperties } from "react"

import { ReportsErrorState } from "./error-state"
import { ReportsLockedState } from "./locked-state"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

type ReportsPageProps = {
  canRead: boolean
  error?: string | null
}

export function ReportsPage({ canRead, error }: ReportsPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex list-enter flex-col gap-1" style={enterStyle(1)}>
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
          Relatórios
        </h1>
        <p className="text-sm text-pretty text-muted-foreground">
          Indicadores e relatórios da organização.
        </p>
      </div>

      {error ? (
        <div className="list-enter" style={enterStyle(2)}>
          <ReportsErrorState description={error} />
        </div>
      ) : null}

      {!error && !canRead ? (
        <div className="list-enter" style={enterStyle(2)}>
          <ReportsLockedState />
        </div>
      ) : null}
    </div>
  )
}
