import { redirect } from "next/navigation"

import {
  customerSectionHref,
  DEFAULT_CUSTOMER_SECTION,
} from "@/lib/customers/sections"

export default async function CustomerDetailRoutePage({
  params,
}: {
  params: Promise<{ customerId: string }>
}) {
  const { customerId } = await params

  redirect(customerSectionHref(customerId, DEFAULT_CUSTOMER_SECTION))
}
