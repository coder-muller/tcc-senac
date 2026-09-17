import { redirect } from "next/navigation"

import {
  customerSectionHref,
  DEFAULT_CUSTOMER_SECTION,
  isCustomerSection,
} from "@/lib/customers/sections"

export default async function CustomerDetailRoutePage({
  params,
  searchParams,
}: {
  params: Promise<{ customerId: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ customerId }, { tab, ...rest }] = await Promise.all([
    params,
    searchParams,
  ])

  // Older links carried the section as `?tab=`; honour it on the way out and
  // keep whatever else the link had (a page, a search).
  const legacy = Array.isArray(tab) ? tab[0] : tab
  const section =
    legacy && isCustomerSection(legacy) ? legacy : DEFAULT_CUSTOMER_SECTION
  const query = new URLSearchParams()

  for (const [key, value] of Object.entries(rest)) {
    for (const item of Array.isArray(value) ? value : value ? [value] : []) {
      query.append(key, item)
    }
  }

  const search = query.toString()

  redirect(
    `${customerSectionHref(customerId, section)}${search ? `?${search}` : ""}`
  )
}
