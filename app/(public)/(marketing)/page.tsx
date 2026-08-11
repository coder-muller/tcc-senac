import { buttonVariants } from "@/components/ui/button"
import { ArrowRightIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import Link from "next/link"

export default function Page() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center space-y-4">
      <div className="max-w-md text-center">
        <h1 className="text-2xl leading-tight font-semibold">Moment</h1>
        <p className="text-sm leading-normal text-pretty text-muted-foreground">
          Um calendário minimalista para gerenciar seu negócio
        </p>
      </div>
      <Link
        href="/sign-in"
        className={cn(buttonVariants({ variant: "default" }), "group")}
      >
        Começar agora{" "}
        <ArrowRightIcon className="transition-transform duration-300 group-hover:translate-x-1" />
      </Link>
    </div>
  )
}
