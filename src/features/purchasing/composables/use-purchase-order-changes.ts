import type { UseMutationReturnType } from '@tanstack/vue-query'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import {
  getPurchaseOrderQueryKey,
  listPurchaseOrdersQueryKey,
  listStockQueryKey,
} from '@/shared/api/generated/@tanstack/vue-query.gen'
import {
  approvePurchaseOrder,
  cancelPurchaseOrder,
  closePurchaseOrder,
  createPurchaseOrder,
  rejectPurchaseOrder,
  submitPurchaseOrder,
  updatePurchaseOrder,
} from '@/shared/api/generated/sdk.gen'
import type {
  DocumentStepRequest,
  DocumentStepWithReasonRequest,
  PurchaseOrder,
  PurchaseOrderRequest,
  UpdatePurchaseOrderRequest,
} from '@/shared/api/generated/types.gen'
import { useIdempotencyKey } from '@/shared/composables/use-idempotency-key'

type OrderMutation<Request> = UseMutationReturnType<PurchaseOrder, Error, Request, unknown>

const PLAIN_STEPS = { submit: submitPurchaseOrder, approve: approvePurchaseOrder } as const
const REASONED_STEPS = {
  reject: rejectPurchaseOrder,
  close: closePurchaseOrder,
  cancel: cancelPurchaseOrder,
} as const

export type PlainStep = keyof typeof PLAIN_STEPS
export type ReasonedStep = keyof typeof REASONED_STEPS

interface PurchaseOrderSteps {
  readonly plainStep: OrderMutation<DocumentStepRequest & { readonly step: PlainStep }>
  readonly reasonedStep: OrderMutation<DocumentStepWithReasonRequest & { readonly step: ReasonedStep }>
}

function useRefresh(): (order: PurchaseOrder) => Promise<void> {
  const queryClient = useQueryClient()

  return async (order) => {
    queryClient.setQueryData(getPurchaseOrderQueryKey({ path: { id: order.id } }), order)
    await Promise.all(
      [listPurchaseOrdersQueryKey(), listStockQueryKey()].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    )
  }
}

export function usePurchaseOrderCreation(): OrderMutation<PurchaseOrderRequest> {
  const { keyFor } = useIdempotencyKey()
  const creation = useMutation({
    mutationFn: async (body: PurchaseOrderRequest) => {
      const headers = { 'Idempotency-Key': keyFor(body) }
      return (await createPurchaseOrder({ body, headers, throwOnError: true })).data
    },
    onSuccess: useRefresh(),
  })

  return creation
}

export function usePurchaseOrderUpdate(id: string): OrderMutation<UpdatePurchaseOrderRequest> {
  const update = useMutation({
    mutationFn: async (body: UpdatePurchaseOrderRequest) =>
      (await updatePurchaseOrder({ path: { id }, body, throwOnError: true })).data,
    onSuccess: useRefresh(),
  })

  return update
}

export function usePurchaseOrderSteps(id: string): PurchaseOrderSteps {
  const onSuccess = useRefresh()
  const path = { id }
  const plainStep = useMutation({
    mutationFn: async ({ step, ...body }: DocumentStepRequest & { readonly step: PlainStep }) =>
      (await PLAIN_STEPS[step]({ path, body, throwOnError: true })).data,
    onSuccess,
  })
  const reasonedStep = useMutation({
    mutationFn: async ({ step, ...body }: DocumentStepWithReasonRequest & { readonly step: ReasonedStep }) =>
      (await REASONED_STEPS[step]({ path, body, throwOnError: true })).data,
    onSuccess,
  })

  return { plainStep, reasonedStep }
}
