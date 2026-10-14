"use client"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  AlertCircleIcon,
  Loading03Icon,
  ReloadIcon,
} from "@hugeicons/core-free-icons"

type CalendarStatusOverlayProps = {
  isLoading: boolean
  isError: boolean
  isRetrying?: boolean
  onRetry: () => void
}

export function CalendarStatusOverlay({
  isLoading,
  isError,
  isRetrying = false,
  onRetry,
}: CalendarStatusOverlayProps) {
  if (!isLoading && !isError) {
    return null
  }

  return (
    <div className="absolute inset-0 z-30 flex animate-in items-center justify-center p-4 duration-150 fade-in motion-reduce:animate-none">
      <div
        aria-hidden
        className="absolute inset-0 bg-background/70 backdrop-blur-md backdrop-saturate-100 [@media(prefers-reduced-transparency:reduce)]:bg-background/90 [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none"
      />
      {isLoading ? (
        <Empty
          role="status"
          aria-live="polite"
          className="relative z-10 w-full max-w-md flex-none border bg-background"
        >
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HugeiconsIcon
                icon={Loading03Icon}
                strokeWidth={2}
                className="animate-spin"
              />
            </EmptyMedia>
            <EmptyTitle>Carregando eventos</EmptyTitle>
            <EmptyDescription>
              Buscando a agenda deste período.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Empty
          role="alert"
          className="relative z-10 w-full max-w-md flex-none border bg-background"
        >
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HugeiconsIcon
                icon={AlertCircleIcon}
                strokeWidth={2}
                className="text-destructive"
              />
            </EmptyMedia>
            <EmptyTitle>Não foi possível carregar os eventos</EmptyTitle>
            <EmptyDescription>
              Tente recarregar a página ou contate o suporte.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={onRetry} disabled={isRetrying}>
              {isRetrying ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <HugeiconsIcon
                  icon={ReloadIcon}
                  strokeWidth={2}
                  data-icon="inline-start"
                />
              )}
              Recarregar
            </Button>
          </EmptyContent>
        </Empty>
      )}
    </div>
  )
}
