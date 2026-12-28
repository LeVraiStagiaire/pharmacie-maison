import Link from 'next/link'
import { chercher, parCode } from '../../lib/catalogue'
import { parseScan } from '../../lib/datamatrix'
import { getDb } from '../../lib/db'
import { boites, chercherBoites, resoudreAlias } from '../../lib/stock'
import ListeBoites from '../ListeBoites'
import Scanner from '../Scanner'

export default async function Chercher({ searchParams }: { searchParams: Promise<{ q?: string; scan?: string }> }) {
  const { q = '', scan } = await searchParams
  const db = getDb()
  const code = scan ? parseScan(scan).code : undefined
  const cip = code && (resoudreAlias(db, code) ?? code)
  const scanne = cip ? parCode(db, cip) : undefined
  const miennes = cip
    ? boites(db).filter(b => b.cip13 === cip || (scanne && b.cis === scanne.cis))
    : chercherBoites(db, q)
  const catalogue = cip ? (scanne ? [scanne] : []) : chercher(db, q)

  return (
    <>
      <h1>Chercher</h1>
      <Scanner page="/chercher" />
      <form action="/chercher" className="rang">
        <input name="q" defaultValue={q} placeholder="Nom ou substance" aria-label="Nom ou substance" />
        <button>Chercher</button>
      </form>
      {(q || cip) && (
        <>
          <h2>Chez vous ({miennes.length})</h2>
          {miennes.length ? <ListeBoites boites={miennes} /> : <p>Vous n’en avez pas.</p>}
          <h2>Dans la base des médicaments</h2>
          {!catalogue.length && <p>Aucun résultat{cip ? ` pour le code ${cip}` : ''}.</p>}
          <ul className="liste">
            {catalogue.map(r => (
              <li key={r.cis}><Link href={`/medicament/${r.cis}`}>{r.nom}<div className="discret">{r.forme}</div></Link></li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
