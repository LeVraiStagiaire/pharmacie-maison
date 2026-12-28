import type { Db } from './db'
import { aujourdhui, dateFr, etatPeremption } from './peremption'
import { aRacheter, boites, type Boite } from './stock'

export type Message = { sujet: string; texte: string }

export function resume(db: Db, jour = aujourdhui()): Message | null {
  const toutes = boites(db)
  const perimes = toutes.filter(b => etatPeremption(b.peremption, jour) === 'perime')
  const bientot = toutes.filter(b => etatPeremption(b.peremption, jour) === 'bientot')
  if (!perimes.length && !bientot.length) return null

  const ligne = (b: Boite) => `- ${b.nom} — ${dateFr(b.peremption)}${b.emplacement ? ` (${b.emplacement})` : ''}`
  const blocs = [
    perimes.length && `Périmés (à rapporter en pharmacie) :\n${perimes.map(ligne).join('\n')}`,
    bientot.length && `Bientôt périmés :\n${bientot.map(ligne).join('\n')}`,
  ]
  const manquants = aRacheter(db, jour)
  if (manquants.length) blocs.push(`À racheter :\n${manquants.map(p => `- ${p.nom}`).join('\n')}`)
  return {
    sujet: `Pharmacie : ${perimes.length + bientot.length} boîte(s) à vérifier`,
    texte: blocs.filter(Boolean).join('\n\n'),
  }
}

/** Au plus un envoi par semaine. La date n'est notée qu'après un envoi réussi. */
export async function envoyerSiDu(db: Db, envoyer: (m: Message) => Promise<unknown>, jour = aujourdhui()) {
  const dernier = db.prepare("SELECT valeur FROM meta WHERE cle = 'dernier_email'").get() as { valeur: string } | undefined
  if (dernier && Date.parse(jour) - Date.parse(dernier.valeur) < 7 * 86_400_000) return false
  const message = resume(db, jour)
  if (!message) return false
  await envoyer(message)
  db.prepare("INSERT OR REPLACE INTO meta VALUES ('dernier_email', ?)").run(jour)
  return true
}
