import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getDb } from '../../../lib/db'
import { surOrdonnance } from '../../../lib/catalogue'
import { dateFr, etatPeremption } from '../../../lib/peremption'
import { boite, emplacements, estAGarder } from '../../../lib/stock'
import { deplacer, entamer } from '../../actions'
import AvisEntamee from '../../AvisEntamee'
import Notice from '../../Notice'
import Ordonnance from '../../Ordonnance'

export default async function Boite({ params }: { params: Promise<{ id: string }> }) {
  const db = getDb()
  const b = boite(db, Number((await params).id))
  if (!b) notFound()
  const etat = etatPeremption(b.peremption)
  const ordonnance = surOrdonnance(db, b.cis)
  const ailleurs = emplacements(db).filter(e => e.id !== b.emplacement_id)

  const infos = (
    <aside>
      <h2>Ma boîte</h2>
      <AvisEntamee produit={b} sauf={b.id} />
      <dl className="carte infos">
        <dt>Péremption</dt>
        <dd><span className={`pastille ${etat}`}>{etat === 'perime' && 'Périmé · '}{dateFr(b.peremption)}</span></dd>
        <dt>Rangement</dt>
        <dd>{b.emplacement ?? 'Non précisé'}</dd>
        <dt>État</dt>
        <dd>{b.entamee ? <span className="pastille bientot">Entamée</span> : 'Non entamée'}</dd>
        <dt>Quantité restante</dt>
        <dd>{b.quantite ?? 'Non renseignée'}</dd>
        <dt>Lot</dt>
        <dd>{b.lot ?? 'Non renseigné'}</dd>
        {ordonnance !== null && (<><dt>Délivrance</dt><dd><Ordonnance db={db} cis={b.cis} /></dd></>)}
        {!ordonnance && (<><dt>Toujours en avoir</dt><dd>{estAGarder(db, b) ? 'Oui' : 'Non'}</dd></>)}
      </dl>
      <details className="deplacer" key={b.emplacement_id}>
        <summary>Déplacer</summary>
        {ailleurs.length ? (
          <form action={deplacer}>
            <input type="hidden" name="id" value={b.id} />
            {ailleurs.map(e => <button key={e.id} name="emplacement" value={e.id} className="second">{e.nom}</button>)}
          </form>
        ) : (
          <p>Aucun autre rangement. <Link href="/foyer">En créer un</Link></p>
        )}
      </details>
      <form action={entamer} className="saisie">
        <input type="hidden" name="id" value={b.id} />
        <input type="hidden" name="entamee" value={b.entamee ? '0' : '1'} />
        <button className="second">{b.entamee ? 'Elle n’est pas entamée' : 'J’ai entamé cette boîte'}</button>
      </form>
      <p className="saisie"><Link href={`/boite/${b.id}/modifier`} className="bouton">Modifier</Link></p>
    </aside>
  )

  return (
    <>
      <h1>{b.nom}</h1>
      {b.cis ? (
        <div className="fiche">
          {infos}
          <Notice db={db} cis={b.cis} />
        </div>
      ) : (
        <>
          {infos}
          <p className="discret">Produit hors base des médicaments : pas de notice.</p>
        </>
      )}
    </>
  )
}
