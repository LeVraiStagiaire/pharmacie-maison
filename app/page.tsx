import Link from 'next/link'
import { getDb } from '../lib/db'
import { etatPeremption } from '../lib/peremption'
import { aRacheter, boites, emplacements } from '../lib/stock'
import Icone from './Icone'
import ListeBoites from './ListeBoites'

export default async function Accueil({ searchParams }: { searchParams: Promise<{ lieu?: string; ajoute?: string }> }) {
  const { lieu, ajoute } = await searchParams
  const db = getDb()
  const toutes = boites(db)
  const alertes = toutes.filter(b => ['perime', 'bientot'].includes(etatPeremption(b.peremption)))
  const manquants = aRacheter(db)
  const lieux = emplacements(db)
  const visibles = lieu ? toutes.filter(b => String(b.emplacement_id) === lieu) : toutes

  return (
    <>
      <header className="bandeau">
        <h1>Ma pharmacie</h1>
        <p>{alertes.length ? 'Quelques boîtes demandent votre attention.' : 'Tout est en ordre.'}</p>
        <div className="chiffres">
          <div><strong>{toutes.length}</strong><span>boîte(s)</span></div>
          <div><strong>{alertes.length}</strong><span>à vérifier</span></div>
          <div><strong>{manquants.length}</strong><span>à racheter</span></div>
        </div>
      </header>
      {ajoute && <p className="message" role="status">Ajouté : {ajoute}</p>}
      {alertes.length > 0 && (
        <details className="repli">
          <summary><h2>À vérifier ({alertes.length})</h2></summary>
          <ListeBoites boites={alertes} />
        </details>
      )}
      {manquants.length > 0 && (
        <>
          <h2>À racheter</h2>
          <ul className="liste">
            {manquants.map(p => (
              <li key={p.cle}>{p.cis ? <Link href={`/medicament/${p.cis}`}>{p.nom}</Link> : p.nom}</li>
            ))}
          </ul>
        </>
      )}
      <h2>Toutes les boîtes ({visibles.length})</h2>
      {lieux.length > 0 && (
        <div className="filtres">
          <Link href="/" aria-current={!lieu || undefined}>Partout</Link>
          {lieux.map(l => (
            <Link key={l.id} href={`/?lieu=${l.id}`} aria-current={lieu === String(l.id) || undefined}>{l.nom}</Link>
          ))}
        </div>
      )}
      {visibles.length ? <ListeBoites boites={visibles} /> : (
        <div className="carte vide">
          <Icone nom="gelule" />
          <p>{lieu ? 'Aucune boîte à cet endroit.' : 'Votre pharmacie est vide pour le moment.'}</p>
          <Link href="/ajouter" className="bouton">Ajouter une boîte</Link>
        </div>
      )}
    </>
  )
}
