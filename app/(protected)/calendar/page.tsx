import { Suspense } from "react"

import { CalendarPage } from "@/components/protected/calendar/calendar-page"
import { CalendarPageFallback } from "@/components/protected/calendar/calendar-page-fallback"

export default function CalendarRoutePage() {
  return (
    <Suspense fallback={<CalendarPageFallback />}>
      <CalendarPage />
    </Suspense>
  )
}
