"use client"

import { useCallback } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import {
  parseISODate,
  parseView,
  startOfLocalDay,
  toISODate,
  type CalendarView,
} from "@/lib/calendar"

export function useCalendarParams() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const view = parseView(searchParams.get("view"))
  const date =
    parseISODate(searchParams.get("date")) ?? startOfLocalDay(new Date())

  const setParams = useCallback(
    (patch: { view?: CalendarView; date?: Date }) => {
      const params = new URLSearchParams(searchParams.toString())
      const nextView = patch.view ?? view
      const nextDate = patch.date ?? date

      params.set("view", nextView)
      params.set("date", toISODate(nextDate))

      router.replace(`${pathname}?${params.toString()}`, { scroll: false })
    },
    [date, pathname, router, searchParams, view]
  )

  return { view, date, setParams }
}
