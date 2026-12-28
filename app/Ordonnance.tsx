import { surOrdonnance } from '../lib/catalogue'
import type { Db } from '../lib/db'

export default function Ordonnance({ db, cis }: { db: Db; cis: string | null }) {
  const statut = surOrdonnance(db, cis)
  if (statut === null) return null
  return <span className={`pastille ${statut ? 'ordonnance' : ''}`}>{statut ? 'Sur ordonnance' : 'Sans ordonnance'}</span>
}
