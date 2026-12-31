import type { Messages } from '@/shared/i18n/locales/vi'

export const sales: Messages['sales'] = {
  create: 'New sales order',
  edit: 'Edit order',
  details: 'Sales order details',
  search: 'Search by number or customer',
  statuses: {
    draft: 'Draft',
    confirmed: 'Confirmed',
    completed: 'Completed',
    closed: 'Closed',
    cancelled: 'Cancelled',
  },
  delivery: 'Delivered',
  deliveryStatuses: { none: 'Nothing yet', partial: 'In part', full: 'In full' },
  customer: 'Customer',
  warehouse: 'Warehouse',
  deliveryAddress: 'Delivery address',
  billingAddress: 'Billing address',
  expectedOn: 'Promised on',
  delivered: 'Delivered',
  open: 'To deliver',
  available: 'Available',
  shortBy: '{quantity} short',
  shortOfStock: 'The warehouse cannot cover the lines marked short. Lower them or change the warehouse.',
  steps: { confirm: 'Confirm order', close: 'Close order', cancel: 'Cancel order' },
  stepTitles: {
    confirm: 'Confirm {number}?',
    close: 'Close {number}?',
    cancel: 'Cancel {number}?',
  },
  stepEffects: {
    confirm: 'Its goods are reserved in {warehouse}. It can no longer be edited.',
    close: 'The rest will not be delivered and is released. What was delivered stays.',
    cancel: 'Its reserved goods are released. It keeps its number and cannot be used again.',
  },
  done: { confirm: '{number} confirmed', close: '{number} closed', cancel: '{number} cancelled' },
}
