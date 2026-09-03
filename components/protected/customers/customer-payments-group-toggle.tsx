"use client"

import {
  customerPaymentGroupLabels,
  customerPaymentGroupShortLabels,
  customerPaymentGroups,
  type CustomerPaymentGroup,
} from "@/lib/payments"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

type CustomerPaymentsGroupToggleProps = {
  value: CustomerPaymentGroup
  onChange: (value: CustomerPaymentGroup) => void
}

export function CustomerPaymentsGroupToggle({
  value,
  onChange,
}: CustomerPaymentsGroupToggleProps) {
  return (
    <Tabs
      value={value}
      onValueChange={(next) => onChange(next as CustomerPaymentGroup)}
      className="w-fit shrink-0 gap-0"
    >
      <TabsList aria-label="Agrupamento dos pagamentos">
        {customerPaymentGroups.map((group) => (
          <TabsTrigger
            key={group}
            value={group}
            aria-label={customerPaymentGroupLabels[group]}
          >
            <span className="sm:hidden">
              {customerPaymentGroupShortLabels[group]}
            </span>
            <span className="hidden sm:inline">
              {customerPaymentGroupLabels[group]}
            </span>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
