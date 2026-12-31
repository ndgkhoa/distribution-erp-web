import type { Messages } from '@/shared/i18n/locales/vi'

export const history: Messages['history'] = {
  title: 'History',
  change: '{field}: {from} → {to}',
  changeCount: '{count} lines changed',
  empty: 'empty',
  fields: {
    receipt: 'Receipt',
    supplier: 'Supplier',
    warehouse: 'Warehouse',
    expected_on: 'Expected on',
    note: 'Note',
    total: 'Total',
  },
  actions: {
    post: 'Posted',
    take_back: 'Receipt cancelled',
    create: 'Created',
    edit: 'Changed',
    dispatch: 'Sent',
    receive: 'Received',
    close: 'Closed',
    auto_approve: 'Approved, being below the limit',
    open: 'Opened',
    enter: 'Saved counts',
    submit: 'Sent for approval',
    approve: 'Approved',
    reject: 'Sent back',
    cancel: 'Cancelled',
  },
}
