import type { Messages } from '@/shared/i18n/locales/vi'

export const en: Messages = {
  app: { name: 'Distribution ERP' },
  apiStatus: { checking: 'Checking the API…', online: 'The API is up', offline: 'The API cannot be reached' },
  dashboard: { title: 'Dashboard' },
  menu: { label: 'Main menu' },
  retry: 'Try again',
  signIn: {
    description: 'Sign in with your company account',
    email: 'Email',
    password: 'Password',
    submit: 'Sign in',
  },
  signOut: 'Sign out',
  roles: {
    admin: 'Administrator',
    manager: 'Manager',
    buyer: 'Buyer',
    warehouse: 'Warehouse staff',
    sales: 'Sales',
  },
  problems: {
    offline: 'The server cannot be reached. Check your connection and try again.',
    unexpected: 'Something went wrong. Request ID: {requestId}',
    invalid_credentials: 'The email or password is wrong',
    account_locked: 'This account is locked. Contact an administrator.',
  },
  validation: {
    required: 'This is required',
    invalid: 'This value is not valid',
    invalid_format: 'The format is not valid',
    too_small: 'Use at least {minimum} characters',
  },
  notFound: { title: 'Page not found', backHome: 'Back to the dashboard' },
}
