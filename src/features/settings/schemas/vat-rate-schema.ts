import { z } from 'zod'

import { zAddVatRateRequest } from '@/shared/api/generated/zod.gen'

export const zVatRateForm = zAddVatRateRequest.extend({ valid_to: z.iso.date().or(z.literal('')) })
