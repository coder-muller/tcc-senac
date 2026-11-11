export const MAX_IMPORT_FILE_BYTES = 2 * 1024 * 1024

/** Per array. A 2 MB file holds about 23k of the smallest records, so this
 *  only rejects payloads built to inflate validation work. */
export const MAX_IMPORT_ROWS = 25_000

export const MAX_IMPORT_ROWS_MESSAGE =
  "O arquivo tem mais de 25.000 registros em uma das listas"
