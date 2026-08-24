import { requireSession } from "@/lib/auth/session"
import { DashboardPage } from "@/components/protected/dashboard/dashboard-page"

export default async function DashboardRoutePage() {
  const { user } = await requireSession()
  const firstName = user.name.split(" ")[0] || user.name

  return <DashboardPage firstName={firstName} />
}
