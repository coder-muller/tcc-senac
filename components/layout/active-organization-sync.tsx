"use client"

import { useEffect, useRef } from "react"
import { useQueryClient } from "@tanstack/react-query"

import {
  organizationKeys,
  resetActiveOrganizationQueries,
} from "@/hooks/use-organizations"

/** Resets tenant query cache when active org changes (incl. layout repair). */
export function ActiveOrganizationSync({
  activeOrganizationId,
}: {
  activeOrganizationId: string
}) {
  const queryClient = useQueryClient()
  const previousIdRef = useRef(activeOrganizationId)

  useEffect(() => {
    if (previousIdRef.current === activeOrganizationId) {
      queryClient.setQueryData(organizationKeys.activeId, activeOrganizationId)
      return
    }

    previousIdRef.current = activeOrganizationId
    void resetActiveOrganizationQueries(queryClient, activeOrganizationId)
  }, [activeOrganizationId, queryClient])

  return null
}
