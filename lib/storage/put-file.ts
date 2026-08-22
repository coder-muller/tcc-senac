export function putFile(
  url: string,
  file: File,
  contentType: string,
  onProgress: (progress: number) => void,
  signal: AbortSignal
) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"))
      return
    }

    const xhr = new XMLHttpRequest()
    xhr.open("PUT", url)
    xhr.setRequestHeader("Content-Type", contentType)

    const abort = () => {
      xhr.abort()
    }

    signal.addEventListener("abort", abort, { once: true })

    const cleanup = () => {
      signal.removeEventListener("abort", abort)
    }

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return
      onProgress(Math.round((event.loaded / event.total) * 100))
    }
    xhr.onload = () => {
      cleanup()
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve()
        return
      }

      reject(new Error("Não foi possível enviar o arquivo. Tente novamente."))
    }
    xhr.onerror = () => {
      cleanup()
      reject(new Error("Não foi possível enviar o arquivo. Tente novamente."))
    }
    xhr.onabort = () => {
      cleanup()
      reject(new DOMException("Aborted", "AbortError"))
    }
    xhr.send(file)
  })
}

export function isAbortError(error: unknown) {
  return error instanceof DOMException
    ? error.name === "AbortError"
    : error instanceof Error && error.name === "AbortError"
}
