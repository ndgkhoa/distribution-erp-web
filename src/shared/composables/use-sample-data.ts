import type { InjectionKey } from 'vue'
import { inject } from 'vue'

type ResetSampleData = () => Promise<void>

export const RESET_SAMPLE_DATA: InjectionKey<ResetSampleData> = Symbol('reset sample data')

export function useSampleData(): { reset: ResetSampleData | undefined } {
  return { reset: inject(RESET_SAMPLE_DATA, undefined) }
}
