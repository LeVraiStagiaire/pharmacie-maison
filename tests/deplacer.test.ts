import { describe, expect, it } from 'vitest'
import { openDb } from '../lib/db'
import { ajouterBoite, ajouterEmplacement, boite, deplacerBoite } from '../lib/stock'

describe('déplacer une boîte', () => {
  it('change son rangement sans toucher au reste', () => {
    const db = openDb(':memory:')
    const cave = ajouterEmplacement(db, 'Cave')
    const cuisine = ajouterEmplacement(db, 'Cuisine')
    const id = ajouterBoite(db, { nom: 'A', emplacementId: cave, quantite: 5, peremption: '2028-01-31', entamee: true })
    deplacerBoite(db, id, cuisine)
    const b = boite(db, id)
    expect([b.emplacement, b.quantite, b.peremption, b.entamee]).toEqual(['Cuisine', 5, '2028-01-31', 1])
  })
})
