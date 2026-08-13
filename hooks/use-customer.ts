"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { getCustomer } from "@/server/customers/get-customer"
import { getCustomerPermissions } from "@/server/customers/get-customer-permissions"
import { updateCustomer } from "@/server/customers/update-customer"
import type { UpdateCustomerInput } from "@/server/customers/customer-schema"

import { customersKeys } from "./use-customers"

export function useCustomer(customerId: string) {
  const queryClient = useQueryClient()

  const {
    data: customer,
    isLoading: isLoadingCustomer,
    isFetching: isFetchingCustomer,
    error: errorCustomer,
    refetch: refetchCustomer,
  } = useQuery({
    queryKey: customersKeys.detail(customerId),
    queryFn: async () => {
      const response = await getCustomer({ id: customerId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })

  const { data: permissions, isLoading: isLoadingPermissions } = useQuery({
    queryKey: customersKeys.permissions,
    queryFn: async () => {
      const response = await getCustomerPermissions()

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })

  const updateCustomerMutation = useMutation({
    mutationFn: async (input: UpdateCustomerInput) => {
      const response = await updateCustomer(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: (data) => {
      queryClient.setQueryData(customersKeys.detail(data.id), data)
      queryClient.invalidateQueries({ queryKey: customersKeys.all })
    },
  })

  const errorMessage =
    errorCustomer instanceof Error ? errorCustomer.message : null

  return {
    customer,
    isLoadingCustomer,
    isFetchingCustomer,
    errorCustomer,
    refetchCustomer,
    isNotFound:
      errorMessage === "Cliente não encontrado" ||
      errorMessage === "Cliente inválido",
    permissions,
    isLoadingPermissions,
    updateCustomerMutation,
  }
}
