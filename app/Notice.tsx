import { composition } from '../lib/catalogue'
import type { Db } from '../lib/db'
import { lireNotice } from '../lib/notice'

/** Composition, posologie et notice d'un médicament ; partagé par la fiche et la boîte. */
export default function Notice({ db, cis }: { db: Db; cis: string }) {
  const notice = lireNotice(db, cis)
  return (
    <>
      <section>
        <h2>Composition</h2>
        <ul className="liste">
          {composition(db, cis).map((c, i) => <li key={i}>{c.substance} {c.dosage} {c.reference && <span className="discret">pour {c.reference}</span>}</li>)}
        </ul>
      </section>

      <section>
        <h2>Posologie (notice officielle)</h2>
        {notice?.posologie
          ? <div className="carte officiel" dangerouslySetInnerHTML={{ __html: notice.posologie }} />
          : <p>Non disponible ici : consultez la notice de la boîte ou le site officiel.</p>}
        {notice && (
          <details>
            <summary>Notice complète</summary>
            <div className="carte officiel" dangerouslySetInnerHTML={{ __html: notice.complete }} />
          </details>
        )}
        <p><a href={`https://infomedicament.beta.gouv.fr/medicaments/${cis}`} target="_blank" rel="noreferrer">Voir sur le site officiel Info Médicament</a></p>
      </section>
    </>
  )
}
