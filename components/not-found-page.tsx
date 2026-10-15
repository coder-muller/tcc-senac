import Link from "next/link"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  DashboardSquare01Icon,
  Compass01Icon,
  Home01Icon,
} from "@hugeicons/core-free-icons"

type NotFoundPageProps = {
  isAuthenticated: boolean
}

export function NotFoundPage({ isAuthenticated }: NotFoundPageProps) {
  return (
    <div className="relative flex min-h-svh w-full items-center justify-center overflow-hidden">
      <Empty>
        <EmptyHeader className="max-w-none">
          <EmptyTitle className="mask-b-from-20% mask-b-to-80% text-9xl font-extrabold">
            404
          </EmptyTitle>
          <EmptyDescription className="-mt-8 text-nowrap text-foreground/80">
            A página que você procura pode ter sido <br />
            movida ou não existe.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <div className="flex gap-2">
            {isAuthenticated ? (
              <>
                <Button
                  nativeButton={false}
                  render={
                    <Link href="/dashboard">
                      <HugeiconsIcon
                        icon={DashboardSquare01Icon}
                        strokeWidth={2}
                        data-icon="inline-start"
                      />
                      Dashboard
                    </Link>
                  }
                />
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={
                    <Link href="/calendar">
                      <HugeiconsIcon
                        icon={Compass01Icon}
                        strokeWidth={2}
                        data-icon="inline-start"
                      />
                      Calendário
                    </Link>
                  }
                />
              </>
            ) : (
              <Button
                nativeButton={false}
                render={
                  <Link href="/">
                    <HugeiconsIcon
                      icon={Home01Icon}
                      strokeWidth={2}
                      data-icon="inline-start"
                    />
                    Início
                  </Link>
                }
              />
            )}
          </div>
        </EmptyContent>
      </Empty>
    </div>
  )
}
