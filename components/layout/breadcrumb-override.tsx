"use client"

import { createContext, useContext, useEffect, useMemo, useState } from "react"

type BreadcrumbOverrideContextValue = {
  label: string | null
  setLabel: (label: string | null) => void
}

const BreadcrumbOverrideContext =
  createContext<BreadcrumbOverrideContextValue | null>(null)

export function BreadcrumbOverrideProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [label, setLabel] = useState<string | null>(null)
  const value = useMemo(() => ({ label, setLabel }), [label])

  return (
    <BreadcrumbOverrideContext.Provider value={value}>
      {children}
    </BreadcrumbOverrideContext.Provider>
  )
}

export function useBreadcrumbOverride(label: string | null) {
  const context = useContext(BreadcrumbOverrideContext)
  const setLabel = context?.setLabel

  useEffect(() => {
    if (!setLabel) return

    setLabel(label)

    return () => setLabel(null)
  }, [label, setLabel])
}

export function useBreadcrumbOverrideLabel() {
  return useContext(BreadcrumbOverrideContext)?.label ?? null
}
