export const COMPANY_SETTINGS_ID = 'company'

export interface CompanySettingsRecord {
  readonly id: typeof COMPANY_SETTINGS_ID
  readonly approvalThreshold: number
  readonly discountLimitPercent: number
}
