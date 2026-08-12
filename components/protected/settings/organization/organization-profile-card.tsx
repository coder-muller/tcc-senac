import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card } from "@/components/ui/card"

type OrganizationProfileCardProps = {
  name: string
  slug: string
  logo: string | null
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

export function OrganizationProfileCard({
  name,
  slug,
  logo,
}: OrganizationProfileCardProps) {
  return (
    <Card className="relative gap-0 py-0">
      <div className="relative h-24 overflow-hidden bg-linear-to-b from-muted/80 to-transparent" />

      <div className="flex flex-col items-center gap-1 px-(--card-spacing) pb-(--card-spacing)">
        <Avatar className="-mt-10 size-20 shadow-xs ring-4 ring-card">
          <AvatarImage src={logo ?? undefined} alt="" />
          <AvatarFallback className="text-xl">
            {getInitials(name)}
          </AvatarFallback>
        </Avatar>

        <h2 className="mt-3 text-lg font-medium">{name}</h2>
        <p className="text-sm text-muted-foreground">{slug}</p>
      </div>
    </Card>
  )
}
