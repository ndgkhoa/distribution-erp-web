import { counts } from '@/shared/i18n/locales/vi/counts'
import { dashboard } from '@/shared/i18n/locales/vi/dashboard'
import { deliveries } from '@/shared/i18n/locales/vi/deliveries'
import { problems, validation } from '@/shared/i18n/locales/vi/errors'
import { history } from '@/shared/i18n/locales/vi/history'
import { orders } from '@/shared/i18n/locales/vi/orders'
import { partners } from '@/shared/i18n/locales/vi/partners'
import { payments } from '@/shared/i18n/locales/vi/payments'
import { prints } from '@/shared/i18n/locales/vi/prints'
import { products } from '@/shared/i18n/locales/vi/products'
import { receipts } from '@/shared/i18n/locales/vi/receipts'
import { receivables } from '@/shared/i18n/locales/vi/receivables'
import { sales } from '@/shared/i18n/locales/vi/sales'
import { search } from '@/shared/i18n/locales/vi/search'
import { settings } from '@/shared/i18n/locales/vi/settings'
import { stock } from '@/shared/i18n/locales/vi/stock'
import { transfers } from '@/shared/i18n/locales/vi/transfers'

export const vi = {
  app: { name: 'ERP phân phối' },
  dashboard,
  search,
  menu: {
    label: 'Menu chính',
    toggle: 'Ẩn hoặc hiện menu',
    comingSoon: 'Sắp có',
    groups: {
      overview: 'Chung',
      purchasing: 'Mua hàng',
      inventory: 'Kho',
      sales: 'Bán hàng',
      receivables: 'Công nợ',
      catalog: 'Danh mục',
      administration: 'Quản trị',
    },
    items: {
      dashboard: 'Tổng quan',
      purchaseOrders: 'Đơn mua hàng',
      receipts: 'Phiếu nhập kho',
      stock: 'Tồn kho',
      movements: 'Sổ kho',
      transfers: 'Chuyển kho',
      counts: 'Kiểm kê',
      salesOrders: 'Đơn bán hàng',
      deliveries: 'Phiếu xuất kho',
      receivables: 'Công nợ phải thu',
      payments: 'Phiếu thu',
      products: 'Sản phẩm',
      partners: 'Đối tác',
      users: 'Người dùng',
      settings: 'Cài đặt',
    },
  },
  preferences: {
    theme: 'Giao diện',
    themes: { light: 'Sáng', dark: 'Tối', auto: 'Theo hệ thống' },
    language: 'Ngôn ngữ',
  },
  skipToContent: 'Đến nội dung chính',
  retry: 'Thử lại',
  signIn: {
    title: 'Đăng nhập',
    description: 'Dùng tài khoản công ty cấp cho bạn',
    tagline: 'Mua hàng, kho và bán hàng trên cùng một sổ',
    steps: {
      purchasing: { title: 'Mua hàng', detail: 'Đơn mua được duyệt trước khi hàng về' },
      inventory: { title: 'Kho', detail: 'Mỗi lần nhập, xuất đều có phiếu' },
      sales: { title: 'Bán hàng', detail: 'Chỉ nhận đơn khi còn đủ hàng' },
    },
    showPassword: 'Hiện mật khẩu',
    hidePassword: 'Ẩn mật khẩu',
    email: 'Email',
    password: 'Mật khẩu',
    submit: 'Đăng nhập',
  },
  account: {
    title: 'Tài khoản của tôi',
    details: 'Thông tin',
    fullName: 'Họ tên',
    role: 'Vai trò',
    warehouses: 'Kho phụ trách',
    managedBy: 'Cần sửa thông tin này, hãy liên hệ quản trị viên.',
    changePassword: 'Đổi mật khẩu',
    changePasswordEffect: 'Các thiết bị khác sẽ bị đăng xuất.',
    currentPassword: 'Mật khẩu hiện tại',
    newPassword: 'Mật khẩu mới',
    newPasswordHint: 'Ít nhất 12 ký tự',
    confirmation: 'Nhập lại mật khẩu mới',
    passwordChanged: 'Đã đổi mật khẩu',
  },
  sampleData: {
    reset: 'Đặt lại dữ liệu mẫu',
    title: 'Đặt lại dữ liệu mẫu?',
    description: 'Mọi thay đổi bạn đã tạo trong trình duyệt này sẽ mất, và bạn cần đăng nhập lại.',
  },
  breadcrumb: 'Vị trí hiện tại',
  cancel: 'Hủy',
  notifications: 'Thông báo',
  forbidden: {
    title: 'Bạn không có quyền xem trang này',
    detail: 'Nếu công việc của bạn cần trang này, hãy nhờ quản trị viên cấp quyền.',
  },
  leave: {
    title: 'Rời trang mà chưa lưu?',
    description: 'Những gì bạn vừa nhập sẽ mất.',
    confirm: 'Rời trang',
  },
  save: 'Lưu',
  list: {
    export: 'Xuất CSV',
    actionsFor: 'Thao tác với {name}',
    columns: 'Cột',
    actions: 'Thao tác',
    range: '{from}–{to} trong {total}',
    page: 'Trang {page} / {pageCount}',
    pageSize: 'Số dòng mỗi trang',
    perPage: '{size} dòng',
    previousPage: 'Trang trước',
    nextPage: 'Trang sau',
    empty: 'Chưa có dữ liệu',
    noResults: 'Không có kết quả phù hợp',
    clearFilters: 'Xóa bộ lọc',
    failed: 'Không tải được danh sách',
  },
  users: {
    create: 'Thêm người dùng',
    createHint: 'Hệ thống tạo một mật khẩu tạm để bạn đưa cho người này.',
    resetPassword: 'Cấp lại mật khẩu',
    resetPasswordTitle: 'Cấp lại mật khẩu cho {name}?',
    resetPasswordEffect: 'Mật khẩu hiện tại không dùng được nữa và người này bị đăng xuất khỏi mọi thiết bị.',
    temporaryPassword: {
      title: 'Mật khẩu tạm của {name}',
      description: 'Chỉ hiện một lần. Hãy đưa cho người này; họ phải đổi mật khẩu khi đăng nhập lần đầu.',
      done: 'Đã ghi lại',
    },
    search: 'Tìm theo tên hoặc email',
    anyRole: 'Mọi vai trò',
    anyStatus: 'Mọi trạng thái',
    warehouses: 'Kho',
    allWarehouses: 'Tất cả kho',
    status: 'Trạng thái',
    statuses: { active: 'Đang hoạt động', locked: 'Đã khóa' },
    statusChanged: { active: 'Đã mở khóa {name}', locked: 'Đã khóa {name}' },
    you: 'Bạn',
    edit: 'Sửa vai trò và kho',
    lock: 'Khóa tài khoản',
    unlock: 'Mở khóa',
    saved: 'Đã lưu quyền của {name}',
  },
  copy: 'Sao chép',
  copied: 'Đã sao chép',
  temporaryPassword: {
    title: 'Đặt mật khẩu của bạn',
    description: 'Bạn đang dùng mật khẩu tạm. Hãy đổi mật khẩu để bắt đầu làm việc.',
  },
  delete: 'Xóa',
  partners,
  products,
  settings,
  stock,
  counts,
  orders,
  receipts,
  sales,
  deliveries,
  payments,
  receivables,
  prints,
  print: 'In',
  transfers,
  history,
  reason: 'Lý do',
  money: '{amount} đ',
  choose: 'Chọn…',
  signOut: 'Đăng xuất',
  roles: {
    admin: 'Quản trị',
    manager: 'Quản lý',
    accountant: 'Kế toán',
    buyer: 'Mua hàng',
    warehouse: 'Nhân viên kho',
    sales: 'Bán hàng',
  },
  problems,
  validation,
  notFound: { title: 'Không tìm thấy trang', backHome: 'Về trang tổng quan' },
}

export type Messages = typeof vi
