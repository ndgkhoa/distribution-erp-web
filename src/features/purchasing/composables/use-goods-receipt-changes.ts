import type { UseMutationReturnType } from '@tanstack/vue-query'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import {
  getGoodsReceiptQueryKey,
  getPurchaseOrderQueryKey,
  listGoodsReceiptsQueryKey,
  listPurchaseOrdersQueryKey,
  listStockMovementsQueryKey,
  listStockQueryKey,
} from '@/shared/api/generated/@tanstack/vue-query.gen'
import {
  cancelGoodsReceipt,
  createGoodsReceipt,
  destroyRejectedGoods,
  postGoodsReceipt,
  returnRejectedGoods,
  updateGoodsReceipt,
} from '@/shared/api/generated/sdk.gen'
import type {
  DocumentStepRequest,
  DocumentStepWithReasonRequest,
  GoodsReceipt,
  GoodsReceiptRequest,
  UpdateGoodsReceiptRequest,
} from '@/shared/api/generated/types.gen'
import { useIdempotencyKey } from '@/shared/composables/use-idempotency-key'

type ReceiptMutation<Request> = UseMutationReturnType<GoodsReceipt, Error, Request, unknown>

const REASONED_REQUESTS = {
  return_rejected: returnRejectedGoods,
  destroy_rejected: destroyRejectedGoods,
  cancel: cancelGoodsReceipt,
}

export type ReasonedStep = keyof typeof REASONED_REQUESTS

interface ReasonedStepRequest extends DocumentStepWithReasonRequest {
  readonly step: ReasonedStep
}

interface GoodsReceiptChanges {
  readonly update: ReceiptMutation<UpdateGoodsReceiptRequest>
  readonly posting: ReceiptMutation<DocumentStepRequest>
  readonly reasonedStep: ReceiptMutation<ReasonedStepRequest>
}

function useRefresh(): (receipt: GoodsReceipt) => Promise<void> {
  const queryClient = useQueryClient()

  return async (receipt) => {
    queryClient.setQueryData(getGoodsReceiptQueryKey({ path: { id: receipt.id } }), receipt)
    await Promise.all(
      [
        listGoodsReceiptsQueryKey(),
        getPurchaseOrderQueryKey({ path: { id: receipt.order.id } }),
        listPurchaseOrdersQueryKey(),
        listStockQueryKey(),
        listStockMovementsQueryKey(),
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    )
  }
}

export function useGoodsReceiptCreation(): ReceiptMutation<GoodsReceiptRequest> {
  const { keyFor } = useIdempotencyKey()
  const creation = useMutation({
    mutationFn: async (body: GoodsReceiptRequest) => {
      const headers = { 'Idempotency-Key': keyFor(body) }
      return (await createGoodsReceipt({ body, headers, throwOnError: true })).data
    },
    onSuccess: useRefresh(),
  })

  return creation
}

export function useGoodsReceiptChanges(id: string): GoodsReceiptChanges {
  const { keyFor } = useIdempotencyKey()
  const onSuccess = useRefresh()
  const path = { id }
  const update = useMutation({
    mutationFn: async (body: UpdateGoodsReceiptRequest) =>
      (await updateGoodsReceipt({ path, body, throwOnError: true })).data,
    onSuccess,
  })
  const posting = useMutation({
    mutationFn: async (body: DocumentStepRequest) => {
      const headers = { 'Idempotency-Key': keyFor(body) }
      return (await postGoodsReceipt({ path, body, headers, throwOnError: true })).data
    },
    onSuccess,
  })
  const reasonedStep = useMutation({
    mutationFn: async ({ step, ...body }: ReasonedStepRequest) =>
      (await REASONED_REQUESTS[step]({ path, body, throwOnError: true })).data,
    onSuccess,
  })

  return { update, posting, reasonedStep }
}
