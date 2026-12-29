import { surOrdonnance } from './catalogue'
import { transaction, type Db } from './db'
import { aujourdhui } from './peremption'
import { normaliser } from './texte'

export type Boite = {
  id: number; cis: string | null; cip13: string | null; nom: string; peremption: string | null
  lot: string | null; serie: string | null; emplacement_id: number | null; emplacement: string | null
  quantite: number | null; entamee: number
}
export type NouvelleBoite = {
  nom: string; cis?: string | null; cip13?: string | null; peremption?: string | null
  lot?: string | null; serie?: string | null; emplacementId?: number | null; quantite?: number | null; entamee?: boolean
}
export type Liste = { id: number; nom: string }

const plat = <T>(lignes: unknown[]) => lignes.map(l => ({ ...(l as object) })) as T[]
const SELECT = 'SELECT b.*, e.nom AS emplacement FROM boite b LEFT JOIN emplacement e ON e.id = b.emplacement_id WHERE b.retiree = 0'

export const boites = (db: Db) =>
  plat<Boite>(db.prepare(`${SELECT} ORDER BY b.peremption IS NULL, b.peremption, b.nom`).all())

export const boite = (db: Db, id: number) => plat<Boite>(db.prepare(`${SELECT} AND b.id = ?`).all(id))[0]

export function ajouterBoite(db: Db, b: NouvelleBoite): number {
  try {
    const r = db.prepare(
      'INSERT INTO boite (nom, cis, cip13, peremption, lot, serie, emplacement_id, quantite, entamee) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ).run(b.nom, b.cis || null, b.cip13 || null, b.peremption || null, b.lot || null, b.serie || null,
      b.emplacementId ?? null, b.quantite ?? null, b.entamee ? 1 : 0)
    return Number(r.lastInsertRowid)
  } catch (e) {
    if (e instanceof Error && e.message.includes('UNIQUE')) throw new Error('Cette boîte est déjà enregistrée.')
    throw e
  }
}

export function modifierBoite(db: Db, id: number, v: { quantite: number | null; peremption: string | null; emplacementId: number | null }) {
  db.prepare('UPDATE boite SET quantite = ?, peremption = ?, emplacement_id = ? WHERE id = ?')
    .run(v.quantite, v.peremption, v.emplacementId, id)
}

export const entamerBoite = (db: Db, id: number, entamee: boolean) => {
  db.prepare('UPDATE boite SET entamee = ? WHERE id = ?').run(entamee ? 1 : 0, id)
}

export const deplacerBoite = (db: Db, id: number, emplacementId: number) => {
  db.prepare('UPDATE boite SET emplacement_id = ? WHERE id = ?').run(emplacementId, id)
}

export const retirerBoite = (db: Db, id: number) => { db.prepare('UPDATE boite SET retiree = 1 WHERE id = ?').run(id) }

// Emplacements et membres : deux listes de noms.
const liste = (table: 'emplacement' | 'membre') => ({
  lire: (db: Db) => plat<Liste>(db.prepare(`SELECT id, nom FROM ${table} ORDER BY nom`).all()),
  ajouter(db: Db, nom: string): number {
    db.prepare(`INSERT OR IGNORE INTO ${table} (nom) VALUES (?)`).run(nom.trim())
    return (db.prepare(`SELECT id FROM ${table} WHERE nom = ?`).get(nom.trim()) as { id: number }).id
  },
  supprimer: (db: Db, id: number) => { db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id) },
})
export const { lire: emplacements, ajouter: ajouterEmplacement, supprimer: supprimerEmplacement } = liste('emplacement')
export const { lire: membres, ajouter: ajouterMembre, supprimer: supprimerMembre } = liste('membre')

export type Produit = { cis?: string | null; nom: string }
const cle = (p: Produit) => p.cis || `nom:${p.nom.toLowerCase()}`

export function definirAGarder(db: Db, p: Produit, garder: boolean) {
  // Un médicament sur ordonnance ne se rachète pas de soi-même.
  if (garder && surOrdonnance(db, p.cis)) return
  if (garder) db.prepare('INSERT OR REPLACE INTO a_garder VALUES (?, ?, ?)').run(cle(p), p.cis || null, p.nom)
  else db.prepare('DELETE FROM a_garder WHERE cle = ?').run(cle(p))
}

export const estAGarder = (db: Db, p: Produit) =>
  !!db.prepare('SELECT 1 FROM a_garder WHERE cle = ?').get(cle(p))

/** Boîtes déjà ouvertes et encore utilisables du même produit : à finir avant d'en ouvrir une autre. */
export const entamees = (db: Db, p: Produit, sauf?: number, jour = aujourdhui()) =>
  boites(db).filter(b => b.entamee && b.id !== sauf && cle(b) === cle(p)
    && b.quantite !== 0 && (!b.peremption || b.peremption >= jour))

export function aRacheter(db: Db, jour = aujourdhui()) {
  const disponibles = new Set(
    boites(db)
      .filter(b => b.quantite !== 0 && (!b.peremption || b.peremption >= jour))
      .map(cle),
  )
  return plat<{ cle: string; cis: string | null; nom: string }>(db.prepare('SELECT * FROM a_garder ORDER BY nom').all())
    .filter(p => !disponibles.has(p.cle) && !surOrdonnance(db, p.cis))
}

export type Traitement = { id: number; membre_id: number; cis: string | null; nom: string; note: string | null }
export const traitements = (db: Db) =>
  plat<Traitement>(db.prepare('SELECT * FROM traitement WHERE actif = 1 ORDER BY nom').all())
export function ajouterTraitement(db: Db, t: { membreId: number; cis?: string | null; nom: string; note?: string }) {
  db.prepare('INSERT INTO traitement (membre_id, cis, nom, note) VALUES (?, ?, ?, ?)')
    .run(t.membreId, t.cis || null, t.nom, t.note || null)
}
export const arreterTraitement = (db: Db, id: number) => { db.prepare('UPDATE traitement SET actif = 0 WHERE id = ?').run(id) }

export const resoudreAlias = (db: Db, code: string) =>
  (db.prepare('SELECT cip13 FROM alias_code WHERE code = ?').get(code) as { cip13: string } | undefined)?.cip13
export function memoriserAlias(db: Db, code: string, cip13: string) {
  transaction(db, () => { db.prepare('INSERT OR REPLACE INTO alias_code VALUES (?, ?)').run(code, cip13) })
}

/** Recherche dans les boîtes du foyer, par nom ou substance active. */
export function chercherBoites(db: Db, q: string): Boite[] {
  const mots = normaliser(q).split(/\s+/).filter(Boolean)
  if (!mots.length) return []
  const substances = db.prepare('SELECT substance FROM composition WHERE cis = ?')
  return boites(db).filter(b => {
    const texte = normaliser([b.nom, ...(substances.all(b.cis) as { substance: string }[]).map(s => s.substance)].join(' '))
    return mots.every(m => texte.includes(m))
  })
}
