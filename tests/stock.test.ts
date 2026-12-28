import { beforeEach, describe, expect, it } from 'vitest'
import { openDb, type Db } from '../lib/db'
import {
  ajouterBoite, aRacheter, ajouterEmplacement, boites, definirAGarder, memoriserAlias,
  modifierBoite, resoudreAlias, retirerBoite,
} from '../lib/stock'

const jour = '2026-12-28'
let db: Db
beforeEach(() => { db = openDb(':memory:') })

describe('stock', () => {
  it('range les boîtes par péremption et donne leur emplacement', () => {
    const sdb = ajouterEmplacement(db, 'Salle de bain')
    ajouterBoite(db, { nom: 'B', peremption: '2028-01-31' })
    ajouterBoite(db, { nom: 'A', peremption: '2026-01-31', emplacementId: sdb })
    expect(boites(db).map(b => [b.nom, b.emplacement])).toEqual([['A', 'Salle de bain'], ['B', null]])
  })

  it('refuse deux fois la même boîte sérialisée', () => {
    ajouterBoite(db, { nom: 'A', cip13: '3400930000001', serie: 'S1' })
    expect(() => ajouterBoite(db, { nom: 'A', cip13: '3400930000001', serie: 'S1' })).toThrow(/déjà/)
    expect(boites(db)).toHaveLength(1)
  })

  it('met à racheter un produit à garder sans boîte utilisable', () => {
    definirAGarder(db, { cis: '60000001', nom: 'Doliprane' }, true)
    expect(aRacheter(db, jour).map(r => r.nom)).toEqual(['Doliprane'])
    const id = ajouterBoite(db, { cis: '60000001', nom: 'Doliprane', peremption: '2028-01-31', quantite: 8 })
    expect(aRacheter(db, jour)).toEqual([])
    modifierBoite(db, id, { quantite: 0, peremption: '2028-01-31', emplacementId: null })
    expect(aRacheter(db, jour)).toHaveLength(1)
  })

  it('ne compte pas une boîte périmée ou retirée', () => {
    definirAGarder(db, { nom: 'Pansements' }, true)
    ajouterBoite(db, { nom: 'Pansements', peremption: '2026-01-31' })
    expect(aRacheter(db, jour)).toHaveLength(1)
    const id = ajouterBoite(db, { nom: 'Pansements' })
    expect(aRacheter(db, jour)).toEqual([])
    retirerBoite(db, id)
    expect(aRacheter(db, jour)).toHaveLength(1)
    expect(boites(db)).toHaveLength(1)
  })

  it('retient un code associé à la main', () => {
    expect(resoudreAlias(db, 'X1')).toBeUndefined()
    memoriserAlias(db, 'X1', '3400930000001')
    expect(resoudreAlias(db, 'X1')).toBe('3400930000001')
  })
})
