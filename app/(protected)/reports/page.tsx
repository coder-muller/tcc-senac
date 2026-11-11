import { ReportsPage } from "@/components/protected/reports/reports-page"
import { requireSession } from "@/lib/auth/session"
import { getReportPermissions } from "@/server/reports/get-report-permissions"

export default async function ReportsRoutePage() {
  const [, permissions] = await Promise.all([
    requireSession(),
    getReportPermissions(),
  ])

  if ("error" in permissions) {
    return <ReportsPage canRead={false} error={permissions.error} />
  }

  return <ReportsPage canRead={permissions.data.canRead} />
}
