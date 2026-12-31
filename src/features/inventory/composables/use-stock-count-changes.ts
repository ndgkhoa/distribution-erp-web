import type { UseMutationReturnType } from '@tanstack/vue-query'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import {
  getStockCountQueryKey,
  listStockCountsQueryKey,
  listStockMovementsQueryKey,
  listStockQueryKey,
} from '@/shared/api/generated/@tanstack/vue-query.gen'
import {
  approveStockCount,
  cancelStockCount,
  enterStockCount,
  openStockCount,
  rejectStockCount,
  submitStockCount,
} from '@/shared/api/generated/sdk.gen'
import type {
  DocumentStepRequest,
  DocumentStepWithReasonRequest,
  EnterStockCountRequest,
  OpenStockCountRequest,
  StockCount,
} from '@/shared/api/generated/types.gen'
import { useIdempotencyKey } from '@/shared/composables/use-idempotency-key'

type CountMutation<Request> = UseMutationReturnType<StockCount, Error, Request, unknown>

interface StockCountChanges {
  readonly entry: CountMutation<EnterStockCountRequest>
  readonly submission: CountMutation<DocumentStepRequest>
  readonly approval: CountMutation<DocumentStepRequest>
  readonly rejection: CountMutation<DocumentStepWithReasonRequest>
  readonly cancellation: CountMutation<DocumentStepWithReasonRequest>
}

function useRefresh(): (count: StockCount) => Promise<void> {
  const queryClient = useQueryClient()

  return async (count) => {
    queryClient.setQueryData(getStockCountQueryKey({ path: { id: count.id } }), count)
    await Promise.all(
      [listStockCountsQueryKey(), listStockQueryKey(), listStockMovementsQueryKey()].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    )
  }
}

export function useStockCountOpening(): CountMutation<OpenStockCountRequest> {
  const { keyFor } = useIdempotencyKey()
  const opening = useMutation({
    mutationFn: async (body: OpenStockCountRequest) => {
      const headers = { 'Idempotency-Key': keyFor(body) }
      const { data } = await openStockCount({ body, headers, throwOnError: true })
      return data
    },
    onSuccess: useRefresh(),
  })

  return opening
}

export function useStockCountChanges(id: string): StockCountChanges {
  const { keyFor } = useIdempotencyKey()
  const onSuccess = useRefresh()
  const path = { id }

  const entry = useMutation({
    mutationFn: async (body: EnterStockCountRequest) =>
      (await enterStockCount({ path, body, throwOnError: true })).data,
    onSuccess,
  })
  const submission = useMutation({
    mutationFn: async (body: DocumentStepRequest) =>
      (await submitStockCount({ path, body, throwOnError: true })).data,
    onSuccess,
  })
  const approval = useMutation({
    mutationFn: async (body: DocumentStepRequest) => {
      const headers = { 'Idempotency-Key': keyFor(body) }
      return (await approveStockCount({ path, body, headers, throwOnError: true })).data
    },
    onSuccess,
  })
  const rejection = useMutation({
    mutationFn: async (body: DocumentStepWithReasonRequest) =>
      (await rejectStockCount({ path, body, throwOnError: true })).data,
    onSuccess,
  })
  const cancellation = useMutation({
    mutationFn: async (body: DocumentStepWithReasonRequest) =>
      (await cancelStockCount({ path, body, throwOnError: true })).data,
    onSuccess,
  })

  return { entry, submission, approval, rejection, cancellation }
}
