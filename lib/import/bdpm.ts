import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { transaction, type Db } from '../db'
import { normaliser } from '../texte'

/** Les fichiers officiels mélangent UTF-8 et Windows-1252. */
function lignes(fichier: string): string[][] {
  const octets = readFileSync(fichier)
  let texte: string
  try {
    texte = new TextDecoder('utf-8', { fatal: true }).decode(octets)
  } catch {
    texte = new TextDecoder('windows-1252').decode(octets)
  }
  return texte.split(/\r?\n/).filter(Boolean).map(l => l.split('\t').map(c => c.trim()))
}

/** Conditions de délivrance qui imposent une ordonnance (une simple surveillance n'en est pas une). */
const ORDONNANCE = /^liste i{1,2}\b|stupéfiant|prescription|réservé à l'usage (hospitalier|professionnel)/i

export function importBdpm(db: Db, dossier: string) {
  const specialites = lignes(join(dossier, 'CIS_bdpm.txt'))
  const presentations = lignes(join(dossier, 'CIS_CIP_bdpm.txt'))
  const composants = lignes(join(dossier, 'CIS_COMPO_bdpm.txt'))
  // Un fichier vide ou tronqué ne doit pas effacer le référentiel en place.
  if (!specialites.length || !presentations.length || !composants.length) {
    throw new Error('Fichiers BDPM vides : import annulé.')
  }

  const cpd = join(dossier, 'CIS_CPD_bdpm.txt')
  const conditions = existsSync(cpd) ? lignes(cpd) : []

  const substances = new Map<string, Set<string>>()
  for (const c of composants) {
    if (!substances.has(c[0])) substances.set(c[0], new Set())
    substances.get(c[0])!.add(c[3])
  }

  transaction(db, () => {
    db.exec('DELETE FROM specialite; DELETE FROM presentation; DELETE FROM composition;')
    const spe = db.prepare('INSERT OR REPLACE INTO specialite VALUES (?, ?, ?, ?, ?, ?)')
    for (const [cis, nom, forme, voie, , , statut] of specialites) {
      spe.run(cis, nom, forme, voie, statut, normaliser(`${nom} ${[...(substances.get(cis) ?? [])].join(' ')}`))
    }
    const pre = db.prepare('INSERT OR REPLACE INTO presentation VALUES (?, ?, ?)')
    for (const p of presentations) if (p[6]) pre.run(p[6], p[0], p[2])
    const com = db.prepare('INSERT INTO composition VALUES (?, ?, ?, ?)')
    // « SA » = substance active ; les « ST » (fraction thérapeutique) feraient doublon.
    for (const c of composants) if (c[6] === 'SA') com.run(c[0], c[3], c[4], c[5])
    // Sans ce fichier, on garde ce qui avait été importé.
    if (conditions.length) {
      db.exec('DELETE FROM ordonnance')
      const ord = db.prepare('INSERT OR IGNORE INTO ordonnance VALUES (?)')
      for (const [cis, condition = ''] of conditions) if (ORDONNANCE.test(condition)) ord.run(cis)
      db.prepare("INSERT OR REPLACE INTO meta VALUES ('cpd', '1')").run()
    }
  })
  return { specialites: specialites.length, presentations: presentations.length }
}
