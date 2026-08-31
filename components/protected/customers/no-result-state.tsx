"use client"

import { FilterXIcon, SearchIcon, SearchXIcon } from "lucide-react"

import type { CustomerInstallmentFilter } from "@/server/customers/customer-schema"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

const statusDescriptions: Record<
  Exclude<CustomerInstallmentFilter, "all">,
  string
> = {
  open: "Nenhum cliente com parcelas em aberto",
  overdue: "Nenhum cliente com parcelas atrasadas",
}

type CustomersNoResultStateProps = {
  search: string
  status: CustomerInstallmentFilter
  onClear: () => void
}

export function CustomersNoResultState({
  search,
  status,
  onClear,
}: CustomersNoResultStateProps) {
  const isFiltered = status !== "all"

  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchIcon />
        </EmptyMedia>
        <EmptyTitle>Nenhum cliente encontrado</EmptyTitle>
        <EmptyDescription>
          {isFiltered
            ? statusDescriptions[status]
            : "Nenhum cliente encontrado"}
          {search ? (
            <>
              {" para a busca "}
              <span className="font-medium text-foreground">
                &quot;{search}&quot;
              </span>
            </>
          ) : null}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={onClear}>
          {isFiltered ? (
            <FilterXIcon data-icon="inline-start" />
          ) : (
            <SearchXIcon data-icon="inline-start" />
          )}
          <span className="hidden md:inline">
            {isFiltered ? "Limpar filtros" : "Limpar busca"}
          </span>
          <span className="md:hidden">Limpar</span>
        </Button>
      </EmptyContent>
    </Empty>
  )
}
