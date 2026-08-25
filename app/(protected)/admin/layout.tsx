import { notFound } from "next/navigation"

import { AdminSectionNav } from "@/components/protected/admin/admin-section-nav"
import { isPlatformAdmin } from "@/lib/auth/role-can"
import { requireSession } from "@/lib/auth/session"

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user } = await requireSession()

  if (!isPlatformAdmin(user)) {
    notFound()
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 md:flex-row md:items-start md:gap-10">
      <AdminSectionNav />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
