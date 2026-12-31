export const COMPANY_SETTINGS_ID = 'company'

export interface CompanySettingsRecord {
  readonly id: typeof COMPANY_SETTINGS_ID
  readonly name: string
  readonly address: string
  readonly taxCode: string
  readonly approvalThreshold: number
  readonly discountLimitPercent: number
}
