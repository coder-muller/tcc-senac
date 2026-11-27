import { Spinner } from "@/components/ui/spinner"

/** One reserved line under the code: checking, error or nothing. */
export function OtpStatus({
  id,
  pending,
  error,
}: {
  id: string
  pending?: boolean
  error?: string | null
}) {
  return (
    <div id={id} className="flex min-h-5 items-center justify-center text-sm">
      {error ? (
        <p role="alert" className="text-center text-destructive">
          {error}
        </p>
      ) : pending ? (
        <p
          role="status"
          className="flex items-center gap-2 text-muted-foreground"
        >
          <Spinner aria-hidden className="size-3.5" />
          Verificando…
        </p>
      ) : null}
    </div>
  )
}
