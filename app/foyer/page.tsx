import Link from 'next/link'
import { getDb } from '../../lib/db'
import { boites, emplacements, membres, traitements } from '../../lib/stock'
import {
  ajouterEmplacement, ajouterMembre, ajouterTraitement, arreterTraitement, supprimerEmplacement, supprimerMembre,
} from '../actions'

export default function Foyer() {
  const db = getDb()
  const personnes = membres(db)
  const prises = traitements(db)
  const noms = [...new Set(boites(db).map(b => b.nom))]

  return (
    <>
      <h1>Foyer</h1>
      <datalist id="mes-produits">{noms.map(n => <option key={n} value={n} />)}</datalist>
      {personnes.map(m => (
        <section key={m.id}>
          <h2>{m.nom}</h2>
          <ul className="liste">
            {prises.filter(t => t.membre_id === m.id).map(t => (
              <li key={t.id} className="rang">
                <span>
                  {t.cis ? <Link href={`/medicament/${t.cis}`}>{t.nom}</Link> : t.nom}
                  {t.note && <div className="discret">{t.note}</div>}
                </span>
                <form action={arreterTraitement}>
                  <input type="hidden" name="id" value={t.id} />
                  <button className="second petit">Arrêter</button>
                </form>
              </li>
            ))}
          </ul>
          <details>
            <summary>Ajouter un traitement</summary>
            <form action={ajouterTraitement} className="bloc">
              <input type="hidden" name="membre" value={m.id} />
              <input name="nom" list="mes-produits" placeholder="Médicament" aria-label="Médicament" required />
              <input name="note" placeholder="Matin et soir, pendant 5 jours…" aria-label="Note de prise" />
              <button>Ajouter</button>
            </form>
          </details>
          <details>
            <summary>Retirer {m.nom} du foyer</summary>
            <form action={supprimerMembre}>
              <input type="hidden" name="id" value={m.id} />
              <button>Confirmer, avec ses traitements</button>
            </form>
          </details>
        </section>
      ))}
      <h2>Nouvelle personne</h2>
      <form action={ajouterMembre} className="rang">
        <input name="nom" placeholder="Prénom" aria-label="Prénom" required />
        <button>Ajouter</button>
      </form>

      <h2>Rangements</h2>
      <ul className="liste">
        {emplacements(db).map(e => (
          <li key={e.id} className="rang">
            {e.nom}
            <form action={supprimerEmplacement}>
              <input type="hidden" name="id" value={e.id} />
              <button className="second petit">Supprimer</button>
            </form>
          </li>
        ))}
      </ul>
      <form action={ajouterEmplacement} className="rang">
        <input name="nom" placeholder="Trousse de voyage" aria-label="Nouveau rangement" required />
        <button>Ajouter</button>
      </form>
    </>
  )
}
