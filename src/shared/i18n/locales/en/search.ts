import type { Messages } from '@/shared/i18n/locales/vi'

export const search: Messages['search'] = {
  label: 'Search',
  placeholder: 'Products, partners, document numbers…',
  hint: 'Type 2 letters or more: name, SKU, barcode, tax code, phone or document number',
  searching: 'Searching…',
  nothing: 'Nothing was found',
  results: 'Search results',
  kinds: {
    product: 'Products',
    partner: 'Partners',
    purchase_order: 'Purchase orders',
    goods_receipt: 'Goods receipts',
    sales_order: 'Sales orders',
    delivery: 'Deliveries',
    payment: 'Payment',
    stock_transfer: 'Stock transfers',
    stock_count: 'Stock counts',
  },
}
