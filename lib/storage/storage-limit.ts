export const BYTES_PER_GB = 1024 * 1024 * 1024

export const MIN_STORAGE_LIMIT_BYTES = Math.round(0.1 * BYTES_PER_GB)
export const DEFAULT_STORAGE_LIMIT_BYTES = MIN_STORAGE_LIMIT_BYTES
export const MAX_STORAGE_LIMIT_BYTES = 1024 * BYTES_PER_GB

export function exceedsStorageLimit(input: {
  usedBytes: number
  limitBytes: number
  incomingBytes: number
}) {
  return input.usedBytes + input.incomingBytes > input.limitBytes
}
