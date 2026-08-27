import { ReportsPage } from "@/components/protected/reports/reports-page"
import { requireSession } from "@/lib/auth/session"
import { getReportPermissions } from "@/server/reports/get-report-permissions"

export default async function ReportsRoutePage() {
  await requireSession()
  const permissions = await getReportPermissions()

  if ("error" in permissions) {
    return <ReportsPage canRead={false} error={permissions.error} />
  }

  return <ReportsPage canRead={permissions.data.canRead} />
}
