export default {
  printWidth: 110,
  semi: false,
  singleQuote: true,
  trailingComma: 'all',
  vueIndentScriptAndStyle: false,
  singleAttributePerLine: false,
  plugins: ['prettier-plugin-tailwindcss'],
  tailwindStylesheet: './src/shared/styles/theme.css',
  tailwindFunctions: ['cn', 'cva'],
}
