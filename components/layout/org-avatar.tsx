import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import type { OrganizationSummary } from "@/server/organizations/organization-schema"

type OrgAvatarProps = {
  org: OrganizationSummary
  muted?: boolean
  className?: string
}

export function OrgAvatar({ org, muted = false, className }: OrgAvatarProps) {
  return (
    <Avatar className={cn("size-5 rounded-full after:rounded-full", className)}>
      {org.logo ? (
        <AvatarImage src={org.logo} alt="" className="rounded-full" />
      ) : null}
      <AvatarFallback
        className={cn(
          "rounded-full font-heading text-[10px] font-semibold transition-colors duration-150",
          muted
            ? "bg-muted text-muted-foreground"
            : "bg-foreground text-background"
        )}
      >
        {org.name.charAt(0)}
      </AvatarFallback>
    </Avatar>
  )
}
