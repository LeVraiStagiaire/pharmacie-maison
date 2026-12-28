import type { Db } from './db'
import { normaliser } from './texte'

export type Specialite = { cis: string; nom: string; forme: string; voie: string; statut: string }
export type Presentation = Specialite & { cip13: string; libelle: string }
export type Composant = { substance: string; dosage: string; reference: string }

const COLS = 's.cis, s.nom, s.forme, s.voie, s.statut'
// node:sqlite renvoie des objets sans prototype, que React refuse de transmettre.
const plat = <T>(lignes: unknown[]) => lignes.map(l => ({ ...(l as object) })) as T[]

export const specialite = (db: Db, cis: string): Specialite | undefined =>
  plat<Specialite>(db.prepare(`SELECT ${COLS} FROM specialite s WHERE cis = ?`).all(cis))[0]

export const parCode = (db: Db, cip13: string): Presentation | undefined =>
  plat<Presentation>(db.prepare(
    `SELECT ${COLS}, p.cip13, p.libelle FROM presentation p JOIN specialite s USING (cis) WHERE p.cip13 = ?`,
  ).all(cip13))[0]

export const presentations = (db: Db, cis: string) =>
  plat<{ cip13: string; libelle: string }>(db.prepare('SELECT cip13, libelle FROM presentation WHERE cis = ?').all(cis))

export const composition = (db: Db, cis: string) =>
  plat<Composant>(db.prepare('SELECT substance, dosage, reference FROM composition WHERE cis = ?').all(cis))

/** `null` : on ne sait pas (fichier non importé ou produit hors base). */
export function surOrdonnance(db: Db, cis: string | null | undefined): boolean | null {
  if (!cis || !db.prepare("SELECT 1 FROM meta WHERE cle = 'cpd'").get() || !specialite(db, cis)) return null
  return !!db.prepare('SELECT 1 FROM ordonnance WHERE cis = ?').get(cis)
}

export function chercher(db: Db, q: string, limite = 30): Specialite[] {
  const mots = normaliser(q).split(/\s+/).filter(Boolean)
  if (!mots.length) return []
  const where = mots.map(() => "s.recherche LIKE ? ESCAPE '\\'").join(' AND ')
  const args = mots.map(m => `%${m.replace(/[\\%_]/g, '\\$&')}%`)
  return plat<Specialite>(db.prepare(`SELECT ${COLS} FROM specialite s WHERE ${where} ORDER BY nom LIMIT ?`).all(...args, limite))
}
