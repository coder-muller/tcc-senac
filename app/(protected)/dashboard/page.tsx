import { requireSession } from "@/lib/auth/session"
import { Card } from "@/components/ui/card"

export default async function DashboardPage() {
  const { user } = await requireSession()
  const firstName = user.name.split(" ")[0] || user.name

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Olá! 👋
        </h1>
        <p className="text-muted-foreground">
          Bem-vindo de volta, {firstName}!
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card className="h-24 bg-muted/40" />
        <Card className="h-24 bg-muted/40" />
        <Card className="h-24 bg-muted/40" />
        <Card className="h-24 bg-muted/40" />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="h-64 bg-muted/40 md:col-span-2" />
        <Card className="h-64 bg-muted/40" />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="h-48 bg-muted/40" />
        <Card className="h-48 bg-muted/40 md:col-span-2" />
      </div>
    </div>
  )
}
