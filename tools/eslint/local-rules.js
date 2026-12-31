const DIRECTIVE = /^(\/\s*<reference|\s*(eslint-|@ts-expect-error|@vite-ignore|@__PURE__))/

const MACROS = new Set([
  'definePage',
  'defineOptions',
  'defineProps',
  'withDefaults',
  'defineModel',
  'defineEmits',
  'defineSlots',
])

const SECTIONS = ['imports', 'types', 'macros', 'state', 'functions', 'effects', 'defineExpose']

const noComments = {
  meta: { type: 'suggestion', schema: [], messages: { found: 'No comments: rename or extract instead.' } },
  create(context) {
    return {
      Program(program) {
        const scriptComments = context.sourceCode.getAllComments()
        const templateComments = program.templateBody?.comments ?? []
        for (const comment of [...scriptComments, ...templateComments]) {
          if (!DIRECTIVE.test(comment.value)) context.report({ loc: comment.loc, messageId: 'found' })
        }
      },
    }
  },
}

function calledFunction(node) {
  if (node.type === 'ExpressionStatement') return calledName(node.expression)
  if (node.type === 'VariableDeclaration') return calledName(node.declarations[0]?.init)
  return undefined
}

function calledName(expression) {
  const call = expression?.type === 'AwaitExpression' ? expression.argument : expression
  return call?.type === 'CallExpression' ? call.callee.name : undefined
}

function sectionOf(node) {
  const name = calledFunction(node)
  if (node.type === 'ImportDeclaration') return 'imports'
  if (node.type.startsWith('TS')) return 'types'
  if (name === 'defineExpose') return 'defineExpose'
  if (MACROS.has(name)) return 'macros'
  if (node.type === 'VariableDeclaration') return 'state'
  if (node.type === 'FunctionDeclaration') return 'functions'
  return 'effects'
}

const scriptSetupOrder = {
  meta: {
    type: 'layout',
    schema: [],
    messages: { order: `'{{ current }}' must come before '{{ previous }}'. Order: ${SECTIONS.join(', ')}.` },
  },
  create(context) {
    return {
      Program(program) {
        let previous = 'imports'
        for (const node of program.body) {
          const current = sectionOf(node)
          if (SECTIONS.indexOf(current) < SECTIONS.indexOf(previous)) {
            context.report({ node, messageId: 'order', data: { current, previous } })
          } else {
            previous = current
          }
        }
      },
    }
  },
}

export const localRules = {
  rules: { 'no-comments': noComments, 'script-setup-order': scriptSetupOrder },
}
