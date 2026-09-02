/** Path the browser opens with an EventSource. */
export const REALTIME_STREAM_PATH = "/api/realtime"

/** Comment frame that keeps proxies from closing an idle stream. */
export const REALTIME_HEARTBEAT_MS = 25_000

/**
 * A stream is authorized once, at connect. Closing it on a schedule bounds how
 * long a revoked session keeps receiving signals — the browser reconnects on
 * its own and authenticates again.
 */
export const REALTIME_STREAM_MAX_AGE_MS = 15 * 60 * 1000

/** Window used to collapse a burst of signals into a single invalidation. */
export const REALTIME_COALESCE_MS = 200

/** Ceiling on concurrent streams the process will hold. */
export const REALTIME_MAX_SUBSCRIBERS = 500
