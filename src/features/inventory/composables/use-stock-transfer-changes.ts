import type { UseMutationReturnType } from '@tanstack/vue-query'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import {
  getStockTransferQueryKey,
  listStockMovementsQueryKey,
  listStockQueryKey,
  listStockTransfersQueryKey,
} from '@/shared/api/generated/@tanstack/vue-query.gen'
import {
  cancelStockTransfer,
  createStockTransfer,
  dispatchStockTransfer,
  receiveStockTransfer,
  updateStockTransfer,
} from '@/shared/api/generated/sdk.gen'
import type {
  DocumentStepRequest,
  DocumentStepWithReasonRequest,
  StockTransfer,
  StockTransferRequest,
  UpdateStockTransferRequest,
} from '@/shared/api/generated/types.gen'
import { useIdempotencyKey } from '@/shared/composables/use-idempotency-key'

type TransferMutation<Request> = UseMutationReturnType<StockTransfer, Error, Request, unknown>

interface StockTransferChanges {
  readonly update: TransferMutation<UpdateStockTransferRequest>
  readonly dispatch: TransferMutation<DocumentStepRequest>
  readonly receipt: TransferMutation<DocumentStepRequest>
  readonly cancellation: TransferMutation<DocumentStepWithReasonRequest>
}

function useRefresh(): (transfer: StockTransfer) => Promise<void> {
  const queryClient = useQueryClient()

  return async (transfer) => {
    queryClient.setQueryData(getStockTransferQueryKey({ path: { id: transfer.id } }), transfer)
    await Promise.all(
      [listStockTransfersQueryKey(), listStockQueryKey(), listStockMovementsQueryKey()].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    )
  }
}

export function useStockTransferCreation(): TransferMutation<StockTransferRequest> {
  const { keyFor } = useIdempotencyKey()
  const creation = useMutation({
    mutationFn: async (body: StockTransferRequest) => {
      const headers = { 'Idempotency-Key': keyFor(body) }
      return (await createStockTransfer({ body, headers, throwOnError: true })).data
    },
    onSuccess: useRefresh(),
  })

  return creation
}

export function useStockTransferChanges(id: string): StockTransferChanges {
  const { keyFor } = useIdempotencyKey()
  const onSuccess = useRefresh()
  const path = { id }

  const update = useMutation({
    mutationFn: async (body: UpdateStockTransferRequest) =>
      (await updateStockTransfer({ path, body, throwOnError: true })).data,
    onSuccess,
  })
  const dispatch = useMutation({
    mutationFn: async (body: DocumentStepRequest) => {
      const headers = { 'Idempotency-Key': keyFor({ step: 'dispatch', ...body }) }
      return (await dispatchStockTransfer({ path, body, headers, throwOnError: true })).data
    },
    onSuccess,
  })
  const receipt = useMutation({
    mutationFn: async (body: DocumentStepRequest) => {
      const headers = { 'Idempotency-Key': keyFor({ step: 'receive', ...body }) }
      return (await receiveStockTransfer({ path, body, headers, throwOnError: true })).data
    },
    onSuccess,
  })
  const cancellation = useMutation({
    mutationFn: async (body: DocumentStepWithReasonRequest) =>
      (await cancelStockTransfer({ path, body, throwOnError: true })).data,
    onSuccess,
  })

  return { update, dispatch, receipt, cancellation }
}
