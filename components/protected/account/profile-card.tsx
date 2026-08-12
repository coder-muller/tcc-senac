import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card } from "@/components/ui/card"

type ProfileCardProps = {
  name: string
  email: string
  image: string | null
  createdAt: Date
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

export function ProfileCard({
  name,
  email,
  image,
  createdAt,
}: ProfileCardProps) {
  return (
    <Card className="relative gap-0 py-0">
      <div className="relative h-24 overflow-hidden bg-linear-to-b from-muted/80 to-transparent" />

      <div className="flex flex-col items-center gap-1 px-(--card-spacing) pb-(--card-spacing)">
        <Avatar className="-mt-10 size-20 shadow-xs ring-4 ring-card">
          <AvatarImage src={image ?? undefined} alt="" />
          <AvatarFallback className="text-xl">
            {getInitials(name)}
          </AvatarFallback>
        </Avatar>

        <h2 className="mt-3 text-lg font-medium">{name}</h2>
        <p className="text-sm text-muted-foreground">{email}</p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
            <GoogleGlyph />
            Conectado via Google
          </span>
          <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
            Membro desde {format(createdAt, "MMM yyyy", { locale: ptBR })}
          </span>
        </div>
      </div>
    </Card>
  )
}

function GoogleGlyph() {
  return (
    <svg aria-hidden="true" className="size-3" viewBox="0 0 24 24" fill="none">
      <path
        d="M21.6 12.227c0-.709-.064-1.39-.182-2.045H12v3.868h5.382a4.6 4.6 0 0 1-1.996 3.018v2.51h3.232c1.891-1.742 2.982-4.305 2.982-7.35Z"
        fill="#4285F4"
      />
      <path
        d="M12 22c2.7 0 4.964-.895 6.618-2.423l-3.232-2.509c-.895.6-2.04.955-3.386.955-2.605 0-4.81-1.76-5.595-4.123H3.064v2.59A9.996 9.996 0 0 0 12 22Z"
        fill="#34A853"
      />
      <path
        d="M6.405 13.9A6.01 6.01 0 0 1 6.09 12c0-.66.114-1.3.315-1.9V7.51H3.064A9.996 9.996 0 0 0 2 12c0 1.614.386 3.14 1.064 4.49l3.34-2.59Z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.977c1.468 0 2.786.505 3.823 1.496l2.868-2.868C16.959 2.99 14.695 2 12 2a9.996 9.996 0 0 0-8.936 5.51l3.34 2.59C7.19 7.736 9.396 5.977 12 5.977Z"
        fill="#EA4335"
      />
    </svg>
  )
}
