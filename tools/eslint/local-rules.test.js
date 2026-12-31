import { RuleTester } from 'eslint'
import { afterAll, describe, it } from 'vitest'
import vueParser from 'vue-eslint-parser'

import { localRules } from './local-rules.js'

RuleTester.afterAll = afterAll
RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({ languageOptions: { parser: vueParser, sourceType: 'module' } })

function component(script, template = '<p />') {
  return {
    filename: 'sample.vue',
    code: `<script setup>\n${script}\n</script>\n<template>${template}</template>`,
  }
}

tester.run('no-comments', localRules.rules['no-comments'], {
  valid: [component('const total = 1'), component('// eslint-disable-next-line no-undef\nrun()')],
  invalid: [
    { ...component('// adds tax\nconst total = 1'), errors: 1 },
    { ...component('const total = 1', '<!-- header --><p />'), errors: 1 },
  ],
})

tester.run('script-setup-order', localRules.rules['script-setup-order'], {
  valid: [
    component(
      "import { ref } from 'vue'\nconst props = defineProps()\nconst open = ref(false)\nfunction close() {}\nwatch(open, close)",
    ),
  ],
  invalid: [
    { ...component('function close() {}\nconst open = ref(false)'), errors: 1 },
    { ...component('const open = ref(false)\nconst props = defineProps()'), errors: 1 },
  ],
})
