import Link from 'next/link'
import { dateFr, etatPeremption } from '../lib/peremption'
import { getDb } from '../lib/db'
import type { Boite } from '../lib/stock'
import Ordonnance from './Ordonnance'

export default function ListeBoites({ boites }: { boites: Boite[] }) {
  return (
    <ul className="liste">
      {boites.map(b => {
        const etat = etatPeremption(b.peremption)
        return (
          <li key={b.id} className={`${etat}-carte`}>
            <Link href={`/boite/${b.id}`}>
              {b.nom}
              <div className="ligne">
                <span className={`pastille ${etat}`}>
                  {etat === 'perime' ? 'Périmé depuis le ' : 'Péremption : '}{dateFr(b.peremption)}
                </span>
                {!!b.entamee && <span className="pastille bientot">Entamée</span>}
                <Ordonnance db={getDb()} cis={b.cis} />
                <span className="discret">
                  {[b.emplacement, b.quantite !== null && `reste ${b.quantite}`].filter(Boolean).join(' · ')}
                </span>
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
