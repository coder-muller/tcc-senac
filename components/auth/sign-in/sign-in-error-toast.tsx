"use client"

import { useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { toast } from "sonner"

export function SignInErrorToast() {
  const searchParams = useSearchParams()

  useEffect(() => {
    if (searchParams.get("error") !== "true") {
      return
    }

    toast.error("Não foi possível autenticar", {
      description: "Tente novamente com Google.",
    })
  }, [searchParams])

  return null
}
