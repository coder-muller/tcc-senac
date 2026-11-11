import { requireSession } from "@/lib/auth/session"
import { getReportPermissions } from "@/server/reports/get-report-permissions"
import { DashboardPage } from "@/components/protected/dashboard/dashboard-page"

export default async function DashboardRoutePage() {
  // Independent reads: the permissions lookup resolves its own session.
  const [{ user }, reports] = await Promise.all([
    requireSession(),
    getReportPermissions(),
  ])
  const firstName = user.name.split(" ")[0] || user.name

  return (
    <DashboardPage
      firstName={firstName}
      canReadReports={"data" in reports ? reports.data.canRead : false}
    />
  )
}
