import type { Metadata } from "next"

import { NotFoundPage } from "@/components/not-found-page"
import { getSession } from "@/lib/auth/session"

export const metadata: Metadata = {
  title: "Página não encontrada",
  description: "A página que você procura pode ter sido movida ou não existe.",
}

export default async function NotFound() {
  const session = await getSession()

  return <NotFoundPage isAuthenticated={session !== null} />
}
