import type { UseMutationReturnType } from '@tanstack/vue-query'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import {
  getSalesOrderQueryKey,
  listSalesOrdersQueryKey,
  listStockQueryKey,
} from '@/shared/api/generated/@tanstack/vue-query.gen'
import {
  approveSalesOrderCredit,
  cancelSalesOrder,
  closeSalesOrder,
  confirmSalesOrder,
  createSalesOrder,
  updateSalesOrder,
} from '@/shared/api/generated/sdk.gen'
import type {
  DocumentStepRequest,
  DocumentStepWithReasonRequest,
  SalesOrder,
  SalesOrderRequest,
  UpdateSalesOrderRequest,
} from '@/shared/api/generated/types.gen'
import { useIdempotencyKey } from '@/shared/composables/use-idempotency-key'

type OrderMutation<Request> = UseMutationReturnType<SalesOrder, Error, Request, unknown>

const REASONED_STEPS = {
  close: closeSalesOrder,
  cancel: cancelSalesOrder,
  approve_credit: approveSalesOrderCredit,
} as const

export type ReasonedStep = keyof typeof REASONED_STEPS

interface SalesOrderSteps {
  readonly confirmation: OrderMutation<DocumentStepRequest>
  readonly reasonedStep: OrderMutation<DocumentStepWithReasonRequest & { readonly step: ReasonedStep }>
}

function useRefresh(): (order: SalesOrder) => Promise<void> {
  const queryClient = useQueryClient()

  return async (order) => {
    queryClient.setQueryData(getSalesOrderQueryKey({ path: { id: order.id } }), order)
    await Promise.all(
      [listSalesOrdersQueryKey(), listStockQueryKey()].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    )
  }
}

export function useSalesOrderCreation(): OrderMutation<SalesOrderRequest> {
  const { keyFor } = useIdempotencyKey()
  const creation = useMutation({
    mutationFn: async (body: SalesOrderRequest) => {
      const headers = { 'Idempotency-Key': keyFor(body) }
      return (await createSalesOrder({ body, headers, throwOnError: true })).data
    },
    onSuccess: useRefresh(),
  })

  return creation
}

export function useSalesOrderUpdate(id: string): OrderMutation<UpdateSalesOrderRequest> {
  const update = useMutation({
    mutationFn: async (body: UpdateSalesOrderRequest) =>
      (await updateSalesOrder({ path: { id }, body, throwOnError: true })).data,
    onSuccess: useRefresh(),
  })

  return update
}

export function useSalesOrderSteps(id: string): SalesOrderSteps {
  const queryClient = useQueryClient()
  const onSuccess = useRefresh()
  const path = { id }

  function refreshOrder(): Promise<void> {
    return queryClient.invalidateQueries({ queryKey: getSalesOrderQueryKey({ path }) })
  }

  const confirmation = useMutation({
    mutationFn: async (body: DocumentStepRequest) =>
      (await confirmSalesOrder({ path, body, throwOnError: true })).data,
    onSuccess,
    onError: refreshOrder,
  })
  const reasonedStep = useMutation({
    mutationFn: async ({ step, ...body }: DocumentStepWithReasonRequest & { readonly step: ReasonedStep }) =>
      (await REASONED_STEPS[step]({ path, body, throwOnError: true })).data,
    onSuccess,
    onError: refreshOrder,
  })

  return { confirmation, reasonedStep }
}
