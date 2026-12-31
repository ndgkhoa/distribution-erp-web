import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import PermissionGate from '@/app/permission-gate.vue'
import { getMeQueryKey } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { Me, Permission } from '@/shared/api/generated/types.gen'
import { i18n } from '@/shared/i18n/i18n'

const BUYER: Me = {
  id: 'u1',
  email: 'buyer@erp.example',
  full_name: 'Phạm Gia Hân',
  role: 'buyer',
  must_change_password: false,
  permissions: ['purchase.read'],
  warehouses: [],
}

function textBehind(permission: Permission | undefined): string {
  const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
  queryClient.setQueryData(getMeQueryKey(), BUYER)
  const wrapper = mount(PermissionGate, {
    props: { permission },
    slots: { default: 'page content' },
    global: { plugins: [i18n, [VueQueryPlugin, { queryClient }]] },
  })
  return wrapper.text()
}

describe('PermissionGate', () => {
  it('shows a page that needs no permission or one the user has', () => {
    expect(textBehind(undefined)).toBe('page content')
    expect(textBehind('purchase.read')).toBe('page content')
  })

  it('replaces a page the user may not view', () => {
    expect(textBehind('user.manage')).toContain('Bạn không có quyền xem trang này')
    expect(textBehind('user.manage')).not.toContain('page content')
  })
})
