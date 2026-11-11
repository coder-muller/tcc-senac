export const MAX_IMPORT_FILE_BYTES = 2 * 1024 * 1024

/** Per array. A 2 MB file cannot hold more than ~20k of the smallest records,
 *  so this only rejects payloads built to inflate validation work. */
export const MAX_IMPORT_ROWS = 20_000
