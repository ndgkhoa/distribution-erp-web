import { isTaxCode } from '#kernel/tax-code.ts'
import type { Database } from '#mock-api/database.ts'
import type { Settings } from '#mock-api/generated/types.gen.ts'
import { ValidationError } from '#mock-api/http/problem.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { COMPANY_SETTINGS_ID } from '#mock-api/settings/company-settings-record.ts'

export class CompanySettingsService {
  private readonly database: Database

  constructor(database: Database) {
    this.database = database
  }

  async get(): Promise<Settings> {
    const record = await this.database.companySettings.get(COMPANY_SETTINGS_ID)
    if (!record) throw new Error('The company settings are missing')
    return {
      company_name: record.name,
      company_address: record.address,
      company_tax_code: record.taxCode,
      approval_threshold: record.approvalThreshold,
      discount_limit_percent: record.discountLimitPercent,
    }
  }

  async update(actor: Actor, settings: Settings): Promise<Settings> {
    actor.requirePermission('settings.manage')
    const taxCode = settings.company_tax_code
    if (!isTaxCode('company', taxCode) && !isTaxCode('branch', taxCode)) {
      throw new ValidationError([{ field: 'company_tax_code', code: 'invalid' }])
    }
    await this.database.companySettings.put({
      id: COMPANY_SETTINGS_ID,
      name: settings.company_name,
      address: settings.company_address,
      taxCode,
      approvalThreshold: settings.approval_threshold,
      discountLimitPercent: settings.discount_limit_percent,
    })
    return settings
  }
}
