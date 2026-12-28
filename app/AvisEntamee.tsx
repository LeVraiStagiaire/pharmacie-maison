import Link from 'next/link'
import { getDb } from '../lib/db'
import { entamees, type Produit } from '../lib/stock'

/** Avertit qu'une autre boîte est déjà ouverte, et dit où la trouver. */
export default function AvisEntamee({ produit, sauf, liens = true }: { produit: Produit; sauf?: number; liens?: boolean }) {
  const ouvertes = entamees(getDb(), produit, sauf)
  if (!ouvertes.length) return null

  return (
    <div className="avis" role="status">
      <strong>{ouvertes.length > 1 ? `${ouvertes.length} boîtes sont déjà entamées` : 'Une boîte est déjà entamée'}</strong>
      <ul>
        {ouvertes.map(b => {
          const lieu = `${b.emplacement ?? 'Rangement non précisé'}${b.quantite !== null ? ` · reste ${b.quantite}` : ''}`
          // Sans lien dans un formulaire : le suivre ferait perdre la saisie.
          return <li key={b.id}>{liens ? <Link href={`/boite/${b.id}`}>{lieu}</Link> : lieu}</li>
        })}
      </ul>
      Finissez-la avant d’en ouvrir une autre.
    </div>
  )
}
