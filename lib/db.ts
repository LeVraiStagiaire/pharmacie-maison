import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export type Db = DatabaseSync

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
-- Référentiel officiel : remplacé à chaque import.
CREATE TABLE IF NOT EXISTS specialite (cis TEXT PRIMARY KEY, nom TEXT NOT NULL, forme TEXT, voie TEXT, statut TEXT, recherche TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS presentation (cip13 TEXT PRIMARY KEY, cis TEXT NOT NULL, libelle TEXT);
CREATE TABLE IF NOT EXISTS composition (cis TEXT NOT NULL, substance TEXT NOT NULL, dosage TEXT, reference TEXT);
CREATE INDEX IF NOT EXISTS composition_cis ON composition (cis);
CREATE TABLE IF NOT EXISTS ordonnance (cis TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS document (cis TEXT PRIMARY KEY, notice BLOB NOT NULL);
CREATE TABLE IF NOT EXISTS meta (cle TEXT PRIMARY KEY, valeur TEXT NOT NULL);
-- Données du foyer : jamais touchées par l'import.
CREATE TABLE IF NOT EXISTS emplacement (id INTEGER PRIMARY KEY, nom TEXT NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS boite (
  id INTEGER PRIMARY KEY, cis TEXT, cip13 TEXT, nom TEXT NOT NULL, peremption TEXT, lot TEXT, serie TEXT,
  emplacement_id INTEGER REFERENCES emplacement(id) ON DELETE SET NULL, quantite INTEGER,
  retiree INTEGER NOT NULL DEFAULT 0, creee TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  entamee INTEGER NOT NULL DEFAULT 0);
CREATE UNIQUE INDEX IF NOT EXISTS boite_serie ON boite (cip13, serie) WHERE serie IS NOT NULL AND retiree = 0;
CREATE TABLE IF NOT EXISTS a_garder (cle TEXT PRIMARY KEY, cis TEXT, nom TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS membre (id INTEGER PRIMARY KEY, nom TEXT NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS traitement (
  id INTEGER PRIMARY KEY, membre_id INTEGER NOT NULL REFERENCES membre(id) ON DELETE CASCADE,
  cis TEXT, nom TEXT NOT NULL, note TEXT, actif INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS alias_code (code TEXT PRIMARY KEY, cip13 TEXT NOT NULL);
`

export function openDb(chemin: string): Db {
  if (chemin !== ':memory:') mkdirSync(dirname(chemin), { recursive: true })
  const db = new DatabaseSync(chemin, { timeout: 5000 })
  db.exec(SCHEMA)
  // Les bases créées avant l'information « entamée » reçoivent la colonne.
  if (!db.prepare("SELECT 1 FROM pragma_table_info('boite') WHERE name = 'entamee'").get())
    db.exec('ALTER TABLE boite ADD COLUMN entamee INTEGER NOT NULL DEFAULT 0')
  return db
}

export const cheminDb = () => process.env.PHARMACIE_DB ?? join(process.cwd(), 'data', 'pharmacie.db')

const global_ = globalThis as typeof globalThis & { pharmaDb?: Db }
export function getDb(): Db {
  return (global_.pharmaDb ??= openDb(cheminDb()))
}

export function transaction<T>(db: Db, fn: () => T): T {
  db.exec('BEGIN')
  try {
    const r = fn()
    db.exec('COMMIT')
    return r
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}
