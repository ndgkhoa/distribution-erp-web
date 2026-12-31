import { z } from 'zod'

import { zChangePasswordRequest } from '@/shared/api/generated/zod.gen'

export const zChangePasswordForm = zChangePasswordRequest
  .extend({ confirmation: z.string().min(1) })
  .refine((form) => form.confirmation === form.new_password, {
    path: ['confirmation'],
    error: 'passwordMismatch',
  })
