import type { UseMutationReturnType } from '@tanstack/vue-query'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import {
  getDeliveryQueryKey,
  getSalesOrderQueryKey,
  listDeliveriesQueryKey,
  listOpenDebtsQueryKey,
  listPaymentsQueryKey,
  listSalesOrdersQueryKey,
  listStockMovementsQueryKey,
  listStockQueryKey,
} from '@/shared/api/generated/@tanstack/vue-query.gen'
import { cancelDelivery, createDelivery, postDelivery, updateDelivery } from '@/shared/api/generated/sdk.gen'
import type {
  Delivery,
  DeliveryRequest,
  DocumentStepRequest,
  DocumentStepWithReasonRequest,
  UpdateDeliveryRequest,
} from '@/shared/api/generated/types.gen'
import { useIdempotencyKey } from '@/shared/composables/use-idempotency-key'

type DeliveryMutation<Request> = UseMutationReturnType<Delivery, Error, Request, unknown>

interface DeliveryChanges {
  readonly update: DeliveryMutation<UpdateDeliveryRequest>
  readonly posting: DeliveryMutation<DocumentStepRequest>
  readonly cancellation: DeliveryMutation<DocumentStepWithReasonRequest>
}

function useRefresh(): (delivery: Delivery) => Promise<void> {
  const queryClient = useQueryClient()

  return async (delivery) => {
    queryClient.setQueryData(getDeliveryQueryKey({ path: { id: delivery.id } }), delivery)
    await Promise.all(
      [
        listDeliveriesQueryKey(),
        getSalesOrderQueryKey({ path: { id: delivery.order.id } }),
        listSalesOrdersQueryKey(),
        listStockQueryKey(),
        listStockMovementsQueryKey(),
        listPaymentsQueryKey(),
        listOpenDebtsQueryKey({ path: { id: delivery.customer.id } }),
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    )
  }
}

export function useDeliveryCreation(): DeliveryMutation<DeliveryRequest> {
  const { keyFor } = useIdempotencyKey()
  const creation = useMutation({
    mutationFn: async (body: DeliveryRequest) => {
      const headers = { 'Idempotency-Key': keyFor(body) }
      return (await createDelivery({ body, headers, throwOnError: true })).data
    },
    onSuccess: useRefresh(),
  })

  return creation
}

export function useDeliveryChanges(id: string): DeliveryChanges {
  const { keyFor } = useIdempotencyKey()
  const onSuccess = useRefresh()
  const path = { id }
  const update = useMutation({
    mutationFn: async (body: UpdateDeliveryRequest) =>
      (await updateDelivery({ path, body, throwOnError: true })).data,
    onSuccess,
  })
  const posting = useMutation({
    mutationFn: async (body: DocumentStepRequest) => {
      const headers = { 'Idempotency-Key': keyFor(body) }
      return (await postDelivery({ path, body, headers, throwOnError: true })).data
    },
    onSuccess,
  })
  const cancellation = useMutation({
    mutationFn: async (body: DocumentStepWithReasonRequest) =>
      (await cancelDelivery({ path, body, throwOnError: true })).data,
    onSuccess,
  })

  return { update, posting, cancellation }
}
