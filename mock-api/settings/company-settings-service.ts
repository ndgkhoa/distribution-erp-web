import type { Database } from '#mock-api/database.ts'
import type { Settings } from '#mock-api/generated/types.gen.ts'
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
      approval_threshold: record.approvalThreshold,
      discount_limit_percent: record.discountLimitPercent,
    }
  }

  async update(actor: Actor, settings: Settings): Promise<Settings> {
    actor.requirePermission('settings.manage')
    await this.database.companySettings.put({
      id: COMPANY_SETTINGS_ID,
      approvalThreshold: settings.approval_threshold,
      discountLimitPercent: settings.discount_limit_percent,
    })
    return settings
  }
}
