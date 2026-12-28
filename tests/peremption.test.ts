import { describe, expect, it } from 'vitest'
import { etatPeremption, finDeMois } from '../lib/peremption'

describe('etatPeremption', () => {
  const jour = '2026-12-28'
  it('périmé la veille, encore bon le jour même', () => {
    expect(etatPeremption('2026-12-27', jour)).toBe('perime')
    expect(etatPeremption('2026-12-28', jour)).toBe('bientot')
  })
  it('bientôt à 60 jours, ok à 61', () => {
    expect(etatPeremption('2027-02-26', jour)).toBe('bientot')
    expect(etatPeremption('2027-02-27', jour)).toBe('ok')
  })
  it('inconnue sans date', () => {
    expect(etatPeremption(null, jour)).toBe('inconnue')
  })
  it('convertit un mois saisi en dernier jour du mois', () => {
    expect(finDeMois('2027-04')).toBe('2027-04-30')
    expect(finDeMois('')).toBeNull()
  })
})
