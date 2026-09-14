import { notFound } from "next/navigation"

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
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      {children}
    </div>
  )
}
