import type { UseMutationReturnType } from '@tanstack/vue-query'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import {
  getDeliveryQueryKey,
  getPaymentQueryKey,
  listOpenDebtsQueryKey,
  listPaymentsQueryKey,
} from '@/shared/api/generated/@tanstack/vue-query.gen'
import { cancelPayment, createPayment, reallocatePayment } from '@/shared/api/generated/sdk.gen'
import type {
  DocumentStepWithReasonRequest,
  Payment,
  PaymentRequest,
  ReallocatePaymentRequest,
} from '@/shared/api/generated/types.gen'
import { useIdempotencyKey } from '@/shared/composables/use-idempotency-key'

type PaymentMutation<Request> = UseMutationReturnType<Payment, Error, Request, unknown>

interface PaymentChanges {
  readonly reallocation: PaymentMutation<ReallocatePaymentRequest>
  readonly cancellation: PaymentMutation<DocumentStepWithReasonRequest>
}

function useRefresh(): (payment: Payment) => Promise<void> {
  const queryClient = useQueryClient()

  return async (payment) => {
    queryClient.setQueryData(getPaymentQueryKey({ path: { id: payment.id } }), payment)
    await Promise.all(
      [
        listPaymentsQueryKey(),
        listOpenDebtsQueryKey({ path: { id: payment.customer.id } }),
        ...payment.allocations.map(({ delivery }) => getDeliveryQueryKey({ path: { id: delivery.id } })),
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    )
  }
}

export function usePaymentCreation(): PaymentMutation<PaymentRequest> {
  const { keyFor } = useIdempotencyKey()
  const creation = useMutation({
    mutationFn: async (body: PaymentRequest) => {
      const headers = { 'Idempotency-Key': keyFor(body) }
      return (await createPayment({ body, headers, throwOnError: true })).data
    },
    onSuccess: useRefresh(),
  })

  return creation
}

export function usePaymentChanges(id: string): PaymentChanges {
  const onSuccess = useRefresh()
  const path = { id }
  const reallocation = useMutation({
    mutationFn: async (body: ReallocatePaymentRequest) =>
      (await reallocatePayment({ path, body, throwOnError: true })).data,
    onSuccess,
  })
  const cancellation = useMutation({
    mutationFn: async (body: DocumentStepWithReasonRequest) =>
      (await cancelPayment({ path, body, throwOnError: true })).data,
    onSuccess,
  })

  return { reallocation, cancellation }
}
