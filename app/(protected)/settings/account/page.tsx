import { redirect } from "next/navigation"

/** The account left settings for its own page; old links still land there. */
export default function LegacyAccountSettingsPage() {
  redirect("/account")
}
