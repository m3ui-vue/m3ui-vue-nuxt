const LIB = '@m3ui-vue/m3ui-vue'

/**
 * Components living in their own entry point, registered only when their optional peer dependencies are installed
 * (every one listed). `test/optionalEntries.test.ts` checks that each entry of the installed library that imports
 * an optional peer has its gate here.
 */
export const OPTIONAL_ENTRIES: Record<string, string | string[]> = {
  [`${LIB}/chart`]: 'chart.js',
  [`${LIB}/code-editor`]: 'codemirror',
  [`${LIB}/markdown`]: 'markdown-it',
  [`${LIB}/rich-text-editor`]: '@tiptap/vue-3',
  [`${LIB}/terminal`]: '@xterm/xterm',
  [`${LIB}/qrcode`]: 'qrcode-generator',
  [`${LIB}/particles`]: ['@tsparticles/engine', '@tsparticles/slim'],
  [`${LIB}/barcode`]: 'jsbarcode',
  [`${LIB}/map`]: 'maplibre-gl',
  [`${LIB}/pdf`]: 'pdfjs-dist',
  // The signer shows the document with the viewer's pdf.js
  [`${LIB}/pdf-sign`]: ['pdf-lib', 'pdfjs-dist'],
  [`${LIB}/math-tex`]: 'katex',
}
