import Link from 'next/link'
import { notFound } from 'next/navigation'
import { specialite, surOrdonnance } from '../../../lib/catalogue'
import { getDb } from '../../../lib/db'
import { boites, estAGarder } from '../../../lib/stock'
import { garder } from '../../actions'
import AvisEntamee from '../../AvisEntamee'
import ListeBoites from '../../ListeBoites'
import Notice from '../../Notice'
import Ordonnance from '../../Ordonnance'

export default async function Fiche({ params }: { params: Promise<{ cis: string }> }) {
  const { cis } = await params
  const db = getDb()
  const s = specialite(db, cis)
  if (!s) notFound()
  const miennes = boites(db).filter(b => b.cis === cis)
  const gardee = estAGarder(db, s)

  return (
    <>
      <h1>{s.nom}</h1>
      <p className="ligne"><Ordonnance db={db} cis={s.cis} /><span className="discret">{s.forme} · voie {s.voie}</span></p>

      <div className="fiche">
        <Notice db={db} cis={s.cis} />
        <aside>
          <h2>Chez vous ({miennes.length})</h2>
          <AvisEntamee produit={s} />
          <ListeBoites boites={miennes} />
          <p><Link href={`/ajouter?cis=${s.cis}`}>Ajouter une boîte</Link></p>
          {surOrdonnance(db, s.cis) ? (
            <p className="discret">Sur ordonnance : pas de suivi « à racheter ».</p>
          ) : (
            <form action={garder}>
              <input type="hidden" name="cis" value={s.cis} />
              <input type="hidden" name="nom" value={s.nom} />
              <input type="hidden" name="garder" value={gardee ? '0' : '1'} />
              <button className="second">{gardee ? 'Ne plus le suivre dans « à racheter »' : 'Toujours en avoir à la maison'}</button>
            </form>
          )}
        </aside>
      </div>
    </>
  )
}
