import { describe, expect, it } from 'vitest'
import { parseScan } from '../lib/datamatrix'

const GS = '\x1d'

describe('parseScan', () => {
  it('lit CIP13, péremption, lot et série d’un DataMatrix français', () => {
    expect(parseScan(`01034009360000001727063010AB123${GS}21SER42`)).toEqual({
      code: '3400936000000', expiry: '2027-06-30', lot: 'AB123', serial: 'SER42',
    })
  })

  it('accepte les champs dans un autre ordre', () => {
    expect(parseScan(`21SER42${GS}10AB123${GS}172701150103400936000000`)).toEqual({
      code: '3400936000000', expiry: '2027-01-15', lot: 'AB123', serial: 'SER42',
    })
  })

  it('prend la fin du mois quand le jour vaut 00, y compris en février bissextile', () => {
    expect(parseScan('010340093600000017280200').expiry).toBe('2028-02-29')
  })

  it('ignore le préfixe de symbologie et un séparateur en tête', () => {
    expect(parseScan(`]d2${GS}0103400936000000`).code).toBe('3400936000000')
  })

  it('lit un code-barres EAN-13 simple', () => {
    expect(parseScan('3400936000000')).toEqual({ code: '3400936000000' })
  })

  it('lit la forme avec parenthèses saisie à la main', () => {
    expect(parseScan('(01)03400936000000(17)270630(10)AB1')).toEqual({
      code: '3400936000000', expiry: '2027-06-30', lot: 'AB1',
    })
  })

  it('n’invente pas de date invalide', () => {
    expect(parseScan('010340093600000017271345').expiry).toBeUndefined()
  })

  it('garde tel quel un code inconnu', () => {
    expect(parseScan('  ABC-99 ')).toEqual({ code: 'ABC-99' })
  })
})
