import type { ReaderOptions } from 'zxing-wasm/reader'

export const OPTIONS_LECTURE: ReaderOptions = {
  formats: ['DataMatrix', 'EAN13', 'Code128'],
  tryHarder: true,
  maxNumberOfSymbols: 1,
  textMode: 'Plain',
}
