import bwipjs from 'bwip-js/node'
import { readBarcodes } from 'zxing-wasm/reader'
import { describe, expect, it } from 'vitest'
import { parseScan } from '../lib/datamatrix'
import { OPTIONS_LECTURE } from '../lib/lecture'

describe('lecture d’une image de boîte', () => {
  it('décode un GS1 DataMatrix jusqu’au CIP13 et à la péremption', async () => {
    const png = await bwipjs.toBuffer({
      bcid: 'gs1datamatrix', text: '(01)03400935955838(17)270630(10)AB123(21)SER42', scale: 6, padding: 10, backgroundcolor: 'FFFFFF',
    })
    const [r] = await readBarcodes(new Uint8Array(png), OPTIONS_LECTURE)
    expect(parseScan(r.text)).toEqual({ code: '3400935955838', expiry: '2027-06-30', lot: 'AB123', serial: 'SER42' })
  })
})
