import Link from 'next/link'
import { chercher, parCode, presentations, specialite } from '../../lib/catalogue'
import { parseScan } from '../../lib/datamatrix'
import { getDb } from '../../lib/db'
import { dateFr } from '../../lib/peremption'
import { boites, emplacements, resoudreAlias } from '../../lib/stock'
import { ajouter } from '../actions'
import AvisEntamee from '../AvisEntamee'
import Ordonnance from '../Ordonnance'
import Scanner from '../Scanner'

type Params = { scan?: string; cis?: string; q?: string; libre?: string; erreur?: string }

export default async function Ajouter({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams
  const db = getDb()
  const scan = p.scan ? parseScan(p.scan) : undefined
  const cip = scan && (resoudreAlias(db, scan.code) ?? scan.code)
  const trouve = cip ? parCode(db, cip) : undefined
  const fiche = trouve ?? (p.cis ? specialite(db, p.cis) : undefined)
  const libre = p.libre?.trim()
  const suite = p.scan ? `scan=${encodeURIComponent(p.scan)}&` : ''
  const resultats = !fiche && p.q ? chercher(db, p.q) : []
  const dejaLa = fiche ? boites(db).filter(b => b.cis === fiche.cis) : []
  const boitesPossibles = fiche && !trouve ? presentations(db, fiche.cis) : []

  return (
    <>
      <h1>Ajouter une boîte</h1>
      {p.erreur && <p className="message perime" role="alert">{p.erreur}</p>}

      {fiche || libre ? (
        <form action={ajouter} className="bloc" key={`${p.scan}${p.cis}${libre}`}>
          <div className="carte">
            <strong>{fiche?.nom ?? libre}</strong>
            {fiche && <div><Ordonnance db={db} cis={fiche.cis} /></div>}
            {trouve && <div className="discret">{trouve.libelle}</div>}
            {!fiche && <div className="discret">Produit hors base des médicaments</div>}
            {dejaLa.length > 0 && (
              <div className="bientot">
                Vous en avez déjà {dejaLa.length} : {dejaLa.map(b => `${b.emplacement ?? 'sans emplacement'} (${dateFr(b.peremption)})`).join(', ')}
              </div>
            )}
          </div>
          <AvisEntamee produit={{ cis: fiche?.cis, nom: fiche?.nom ?? libre! }} liens={false} />
          <input type="hidden" name="nom" value={libre ?? ''} />
          <input type="hidden" name="cis" value={fiche?.cis ?? ''} />
          <input type="hidden" name="code" value={scan?.code ?? ''} />
          <input type="hidden" name="serie" value={scan?.serial ?? ''} />
          <input type="hidden" name="peremptionExacte" value={scan?.expiry ?? ''} />
          {trouve && <input type="hidden" name="cip13" value={trouve.cip13} />}
          {boitesPossibles.length > 0 && (
            <label>Conditionnement
              <select name="cip13">
                {boitesPossibles.map(b => <option key={b.cip13} value={b.cip13}>{b.libelle}</option>)}
              </select>
            </label>
          )}
          <label>Péremption (mois indiqué sur la boîte)
            <input type="month" name="peremption" defaultValue={scan?.expiry?.slice(0, 7)} />
          </label>
          <label>Rangement
            <select name="emplacement">
              <option value="">Non précisé</option>
              {emplacements(db).map(e => <option key={e.id} value={e.id}>{e.nom}</option>)}
            </select>
          </label>
          <label>Quantité restante (comprimés, doses…), facultatif <input name="quantite" type="number" min="0" inputMode="numeric" /></label>
          <label className="case"><input type="checkbox" name="entamee" value="1" /> Boîte déjà entamée</label>
          <label>Lot <input name="lot" defaultValue={scan?.lot} /></label>
          <button>Enregistrer</button>
          <Link href="/ajouter">Annuler</Link>
        </form>
      ) : (
        <>
          <Scanner page="/ajouter" />
          {scan && <p className="message">Code {scan.code} inconnu. Cherchez le médicament par son nom : le code sera retenu.</p>}
          {!scan && (
            <form action="/ajouter" className="rang">
              <input name="scan" placeholder="Ou code CIP13 (3400…)" aria-label="Code de la boîte" />
              <button>OK</button>
            </form>
          )}
          <h2>Par le nom</h2>
          <form action="/ajouter" className="rang">
            {p.scan && <input type="hidden" name="scan" value={p.scan} />}
            <input name="q" defaultValue={p.q} placeholder="Doliprane 1000" aria-label="Nom ou substance" />
            <button>Chercher</button>
          </form>
          <ul className="liste">
            {resultats.map(r => (
              <li key={r.cis}><Link href={`/ajouter?${suite}cis=${r.cis}`}>{r.nom}<div className="discret">{r.forme}</div></Link></li>
            ))}
          </ul>
          {p.q && (
            <p>Pas dans la liste ? <Link href={`/ajouter?${suite}libre=${encodeURIComponent(p.q)}`}>Ajouter « {p.q} » tel quel</Link></p>
          )}
        </>
      )}
    </>
  )
}
