import Link from 'next/link'
import { notFound } from 'next/navigation'
import { surOrdonnance } from '../../../../lib/catalogue'
import { getDb } from '../../../../lib/db'
import { boite, emplacements, estAGarder } from '../../../../lib/stock'
import { garder, modifier, retirer } from '../../../actions'

export default async function Modifier({ params }: { params: Promise<{ id: string }> }) {
  const db = getDb()
  const b = boite(db, Number((await params).id))
  if (!b) notFound()
  const gardee = estAGarder(db, b)

  return (
    <>
      <p><Link href={`/boite/${b.id}`}>← Retour à la boîte</Link></p>
      <h1>Modifier : {b.nom}</h1>
      <form action={modifier} className="bloc">
        <input type="hidden" name="id" value={b.id} />
        <input type="hidden" name="peremptionExacte" value={b.peremption ?? ''} />
        <label>Péremption <input type="month" name="peremption" defaultValue={b.peremption?.slice(0, 7)} /></label>
        <label>Rangement
          <select name="emplacement" defaultValue={b.emplacement_id ?? ''}>
            <option value="">Non précisé</option>
            {emplacements(db).map(e => <option key={e.id} value={e.id}>{e.nom}</option>)}
          </select>
        </label>
        <label>Quantité restante <input name="quantite" type="number" min="0" inputMode="numeric" defaultValue={b.quantite ?? ''} /></label>
        <button>Enregistrer</button>
      </form>
      {!surOrdonnance(db, b.cis) && (
        <form action={garder} className="saisie">
          <input type="hidden" name="cis" value={b.cis ?? ''} />
          <input type="hidden" name="nom" value={b.nom} />
          <input type="hidden" name="garder" value={gardee ? '0' : '1'} />
          <button className="second">{gardee ? 'Ne plus le suivre dans « à racheter »' : 'Toujours en avoir à la maison'}</button>
        </form>
      )}
      <details>
        <summary>Retirer cette boîte</summary>
        <form action={retirer}>
          <input type="hidden" name="id" value={b.id} />
          <button>Confirmer : jetée ou terminée</button>
        </form>
      </details>
    </>
  )
}
