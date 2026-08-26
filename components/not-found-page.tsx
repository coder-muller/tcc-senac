import { CompassIcon, HouseIcon, LayoutDashboardIcon } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"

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
                      <LayoutDashboardIcon data-icon="inline-start" />
                      Dashboard
                    </Link>
                  }
                />
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={
                    <Link href="/calendar">
                      <CompassIcon data-icon="inline-start" />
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
                    <HouseIcon data-icon="inline-start" />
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
