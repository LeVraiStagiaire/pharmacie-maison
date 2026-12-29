'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { parCode, specialite } from '../lib/catalogue'
import { getDb } from '../lib/db'
import { finDeMois } from '../lib/peremption'
import * as stock from '../lib/stock'

const texte = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const entier = (f: FormData, k: string) => {
  const v = texte(f, k)
  return /^\d{1,6}$/.test(v) ? Number(v) : null
}
/** Garde le jour lu sur la boîte tant que le mois affiché n'a pas été changé. */
const peremption = (f: FormData) => {
  const mois = texte(f, 'peremption')
  const exacte = texte(f, 'peremptionExacte')
  return mois && exacte.startsWith(mois) ? exacte : finDeMois(mois)
}

export async function ajouter(f: FormData) {
  const db = getDb()
  const cip13 = texte(f, 'cip13') || null
  const cis = (cip13 && parCode(db, cip13)?.cis) || texte(f, 'cis') || null
  const nom = (cis && specialite(db, cis)?.nom) || texte(f, 'nom')
  if (!nom) redirect('/ajouter')
  const code = texte(f, 'code')
  try {
    stock.ajouterBoite(db, {
      nom, cis, cip13,
      peremption: peremption(f), lot: texte(f, 'lot'), serie: texte(f, 'serie'),
      emplacementId: entier(f, 'emplacement'),
      quantite: entier(f, 'quantite'),
      entamee: texte(f, 'entamee') === '1',
    })
  } catch (e) {
    redirect(`/ajouter?erreur=${encodeURIComponent((e as Error).message)}`)
  }
  // Code inconnu de la base, associé à la main : on le retient.
  if (code && cip13 && code !== cip13 && !parCode(db, code)) stock.memoriserAlias(db, code, cip13)
  revalidatePath('/')
  redirect(`/?ajoute=${encodeURIComponent(nom)}`)
}

export async function modifier(f: FormData) {
  const id = entier(f, 'id')!
  stock.modifierBoite(getDb(), id, {
    quantite: entier(f, 'quantite'), peremption: peremption(f), emplacementId: entier(f, 'emplacement'),
  })
  revalidatePath('/', 'layout')
  redirect(`/boite/${id}`)
}

export async function entamer(f: FormData) {
  const id = entier(f, 'id')!
  stock.entamerBoite(getDb(), id, texte(f, 'entamee') === '1')
  revalidatePath('/', 'layout')
  redirect(`/boite/${id}`)
}

export async function deplacer(f: FormData) {
  const [id, emplacement] = [entier(f, 'id')!, entier(f, 'emplacement')]
  if (emplacement) stock.deplacerBoite(getDb(), id, emplacement)
  revalidatePath('/', 'layout')
  redirect(`/boite/${id}`)
}

export async function retirer(f: FormData) {
  stock.retirerBoite(getDb(), entier(f, 'id')!)
  revalidatePath('/', 'layout')
  redirect('/')
}

export async function garder(f: FormData) {
  stock.definirAGarder(getDb(), { cis: texte(f, 'cis') || null, nom: texte(f, 'nom') }, texte(f, 'garder') === '1')
  revalidatePath('/', 'layout')
}

export async function ajouterMembre(f: FormData) {
  if (texte(f, 'nom')) stock.ajouterMembre(getDb(), texte(f, 'nom'))
  revalidatePath('/foyer')
}
export async function supprimerMembre(f: FormData) {
  stock.supprimerMembre(getDb(), entier(f, 'id')!)
  revalidatePath('/foyer')
}
export async function ajouterEmplacement(f: FormData) {
  if (texte(f, 'nom')) stock.ajouterEmplacement(getDb(), texte(f, 'nom'))
  revalidatePath('/', 'layout')
}
export async function supprimerEmplacement(f: FormData) {
  stock.supprimerEmplacement(getDb(), entier(f, 'id')!)
  revalidatePath('/', 'layout')
}
export async function ajouterTraitement(f: FormData) {
  const db = getDb()
  const [membreId, nom] = [entier(f, 'membre'), texte(f, 'nom')]
  // Si le nom choisi est celui d'une boîte du foyer, on lie la fiche.
  const cis = stock.boites(db).find(b => b.nom === nom)?.cis
  if (membreId && nom) stock.ajouterTraitement(db, { membreId, cis, nom, note: texte(f, 'note') })
  revalidatePath('/foyer')
}
export async function arreterTraitement(f: FormData) {
  stock.arreterTraitement(getDb(), entier(f, 'id')!)
  revalidatePath('/foyer')
}
