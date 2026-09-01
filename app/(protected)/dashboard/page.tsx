import { requireSession } from "@/lib/auth/session"
import { getReportPermissions } from "@/server/reports/get-report-permissions"
import { DashboardPage } from "@/components/protected/dashboard/dashboard-page"

export default async function DashboardRoutePage() {
  const { user } = await requireSession()
  const firstName = user.name.split(" ")[0] || user.name
  const reports = await getReportPermissions()

  return (
    <DashboardPage
      firstName={firstName}
      canReadReports={"data" in reports ? reports.data.canRead : false}
    />
  )
}
