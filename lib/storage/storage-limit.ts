export const DEFAULT_STORAGE_LIMIT_BYTES = 1024 * 1024 * 1024
export const MAX_STORAGE_LIMIT_BYTES = 1024 * DEFAULT_STORAGE_LIMIT_BYTES

export function exceedsStorageLimit(input: {
  usedBytes: number
  limitBytes: number
  incomingBytes: number
}) {
  return input.usedBytes + input.incomingBytes > input.limitBytes
}
