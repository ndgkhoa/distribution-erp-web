import { z } from 'zod'

import { zCreateReferenceRequest } from '@/shared/api/generated/zod.gen'

export const zReferenceForm = zCreateReferenceRequest.extend({ code: z.string() })
