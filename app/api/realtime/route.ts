import {
  REALTIME_HEARTBEAT_MS,
  REALTIME_STREAM_MAX_AGE_MS,
  type RealtimeMessage,
} from "@/lib/realtime"
import { getActiveMemberContext } from "@/server/organizations/get-active-member"
import { subscribeToOrganization } from "@/server/realtime/broadcaster"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const encoder = new TextEncoder()

function frame(event: string, data: unknown) {
  return encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
}

export async function GET(request: Request) {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return Response.json({ error: context.error }, { status: 401 })
  }

  const { organizationId } = context.data
  let release: (() => void) | null = null

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false

      function send(chunk: Uint8Array) {
        if (closed) {
          return
        }

        try {
          controller.enqueue(chunk)
        } catch {
          close()
        }
      }

      const heartbeat = setInterval(() => {
        send(encoder.encode(": ping\n\n"))
      }, REALTIME_HEARTBEAT_MS)

      // Authorization is resolved once, at connect. Ending the stream on a
      // timer makes the browser reconnect and authenticate again.
      const maxAge = setTimeout(close, REALTIME_STREAM_MAX_AGE_MS)

      function close() {
        if (closed) {
          return
        }

        closed = true
        clearInterval(heartbeat)
        clearTimeout(maxAge)
        request.signal.removeEventListener("abort", close)
        release?.()
        release = null

        try {
          controller.close()
        } catch {
          // Already closed by the runtime.
        }
      }

      const unsubscribe = subscribeToOrganization(
        organizationId,
        (message: RealtimeMessage) => {
          send(frame("change", message))
        }
      )

      if (!unsubscribe) {
        send(frame("busy", { at: Date.now() }))
        close()

        return
      }

      release = unsubscribe

      if (request.signal.aborted) {
        close()

        return
      }

      request.signal.addEventListener("abort", close)
      send(frame("ready", { at: Date.now() }))
    },
    cancel() {
      release?.()
      release = null
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-store, no-transform",
      Connection: "keep-alive",
      // Traefik does not buffer, but a proxy in front of it might.
      "X-Accel-Buffering": "no",
    },
  })
}
