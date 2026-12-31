export const vi = {
  app: { name: 'ERP phân phối' },
  apiStatus: {
    checking: 'Đang kiểm tra API…',
    online: 'API đang hoạt động',
    offline: 'Không kết nối được API',
  },
  dashboard: { title: 'Tổng quan' },
  menu: { label: 'Menu chính' },
  retry: 'Thử lại',
  signIn: {
    description: 'Đăng nhập bằng tài khoản công ty của bạn',
    email: 'Email',
    password: 'Mật khẩu',
    submit: 'Đăng nhập',
  },
  signOut: 'Đăng xuất',
  roles: {
    admin: 'Quản trị',
    manager: 'Quản lý',
    buyer: 'Mua hàng',
    warehouse: 'Nhân viên kho',
    sales: 'Bán hàng',
  },
  problems: {
    offline: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.',
    unexpected: 'Có lỗi xảy ra. Mã yêu cầu: {requestId}',
    invalid_credentials: 'Email hoặc mật khẩu không đúng',
    account_locked: 'Tài khoản đã bị khóa. Hãy liên hệ quản trị viên.',
  },
  validation: {
    required: 'Không được để trống',
    invalid: 'Giá trị không hợp lệ',
    invalid_format: 'Không đúng định dạng',
    too_small: 'Cần ít nhất {minimum} ký tự',
  },
  notFound: { title: 'Không tìm thấy trang', backHome: 'Về trang tổng quan' },
}

export type Messages = typeof vi
