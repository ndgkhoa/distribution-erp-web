import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import NumberField from '@/shared/components/number-field.vue'
import { i18n } from '@/shared/i18n/i18n'

function mountField(modelValue: number): ReturnType<typeof mount<typeof NumberField>> {
  return mount(NumberField, {
    props: { modelValue, label: 'Amount', suffix: 'đ' },
    global: { plugins: [i18n] },
  })
}

describe('NumberField', () => {
  it('groups digits, and shows plain ones while typing', async () => {
    const field = mountField(5_000_000)
    const input = field.get('input')
    expect(input.element.value).toBe('5.000.000')

    await input.trigger('focusin')

    expect(input.element.value).toBe('5000000')
  })

  it.each([
    { typed: '12000', expected: 12_000 },
    { typed: '1.200.000', expected: 1_200_000 },
    { typed: '2.5', expected: Number.NaN },
    { typed: '-5', expected: Number.NaN },
    { typed: '', expected: Number.NaN },
  ])('reads "$typed" as $expected', async ({ typed, expected }) => {
    const field = mountField(0)

    await field.get('input').setValue(typed)

    expect(field.emitted('update:modelValue')?.at(-1)).toEqual([expected])
  })
})
