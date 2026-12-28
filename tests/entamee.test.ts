import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { beforeEach, describe, expect, it } from 'vitest'
import { openDb, type Db } from '../lib/db'
import { ajouterBoite, ajouterEmplacement, boite, entamerBoite, entamees, retirerBoite } from '../lib/stock'

const jour = '2026-12-28'
const doliprane = { cis: '60000001', nom: 'Doliprane' }
let db: Db
beforeEach(() => { db = openDb(':memory:') })

describe('boîte entamée', () => {
  it('signale l’autre boîte entamée du même médicament, avec son rangement', () => {
    const sdb = ajouterEmplacement(db, 'Salle de bain')
    const ouverte = ajouterBoite(db, { ...doliprane, emplacementId: sdb, entamee: true })
    const neuve = ajouterBoite(db, doliprane)
    ajouterBoite(db, { cis: '60000002', nom: 'Spasfon', entamee: true })
    expect(entamees(db, doliprane, neuve, jour).map(b => [b.id, b.emplacement])).toEqual([[ouverte, 'Salle de bain']])
  })

  it('ne signale pas la boîte qu’on regarde', () => {
    const id = ajouterBoite(db, { ...doliprane, entamee: true })
    expect(entamees(db, doliprane, id, jour)).toEqual([])
  })

  it('ignore une boîte vide, périmée ou retirée', () => {
    ajouterBoite(db, { ...doliprane, entamee: true, quantite: 0 })
    ajouterBoite(db, { ...doliprane, entamee: true, peremption: '2026-11-30' })
    retirerBoite(db, ajouterBoite(db, { ...doliprane, entamee: true }))
    expect(entamees(db, doliprane, undefined, jour)).toEqual([])
  })

  it('se marque et se démarque après coup', () => {
    const id = ajouterBoite(db, { nom: 'Pansements' })
    entamerBoite(db, id, true)
    expect(entamees(db, { nom: 'pansements' }, undefined, jour)).toHaveLength(1)
    entamerBoite(db, id, false)
    expect(boite(db, id).entamee).toBe(0)
  })

  it('met à niveau une base créée sans cette information', () => {
    const chemin = join(mkdtempSync(join(tmpdir(), 'db-')), 'ancienne.db')
    const ancienne = new DatabaseSync(chemin)
    ancienne.exec(`CREATE TABLE boite (id INTEGER PRIMARY KEY, cis TEXT, cip13 TEXT, nom TEXT NOT NULL, peremption TEXT, lot TEXT, serie TEXT,
      emplacement_id INTEGER, quantite INTEGER, retiree INTEGER NOT NULL DEFAULT 0, creee TEXT);
      INSERT INTO boite (nom) VALUES ('Doliprane')`)
    ancienne.close()
    const neuve = openDb(chemin)
    expect([boite(neuve, 1).nom, boite(neuve, 1).entamee]).toEqual(['Doliprane', 0])
    neuve.close()
  })
})
