import { createWriteStream, mkdirSync } from 'node:fs'
import { rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

export type Source = { fichier: string; url: string }
type Obtenir = (url: string) => Promise<Response>

const BDPM = 'https://base-donnees-publique.medicaments.gouv.fr/download/file/'
const NOTICES = 'https://www.data.gouv.fr/api/1/datasets/rcp-et-notices-de-medicaments-en-html-info-medicament/'

export async function sources(obtenir: Obtenir = fetch): Promise<Source[]> {
  const liste = ['CIS_bdpm.txt', 'CIS_CIP_bdpm.txt', 'CIS_COMPO_bdpm.txt', 'CIS_CPD_bdpm.txt']
    .map(fichier => ({ fichier, url: BDPM + fichier }))
  const reponse = await obtenir(NOTICES)
  if (!reponse.ok) throw new Error(`data.gouv.fr : erreur ${reponse.status}`)
  const jeu = (await reponse.json()) as { resources: { title: string; url: string }[] }
  // Titre suivi de l'identifiant de version, qui commence par la date : on prend le plus récent.
  const notices = jeu.resources
    .filter(r => r.title.startsWith('infomedicament-html-notice/'))
    .sort((a, b) => b.title.localeCompare(a.title))[0]
  if (!notices) throw new Error('Export des notices introuvable sur data.gouv.fr.')
  return [...liste, { fichier: 'notices.csv.gz', url: notices.url }]
}

/** Écrit d'abord à côté : un échec laisse intact le fichier déjà présent. */
export async function telecharger({ fichier, url }: Source, dossier: string, obtenir: Obtenir = fetch) {
  mkdirSync(dossier, { recursive: true })
  const reponse = await obtenir(url)
  if (!reponse.ok || !reponse.body) throw new Error(`${fichier} : erreur ${reponse.status}`)
  const partiel = join(dossier, `${fichier}.partiel`)
  try {
    await pipeline(Readable.fromWeb(reponse.body as Parameters<typeof Readable.fromWeb>[0]), createWriteStream(partiel))
    await rename(partiel, join(dossier, fichier))
  } finally {
    await rm(partiel, { force: true })
  }
}
