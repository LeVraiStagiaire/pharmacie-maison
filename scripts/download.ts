// npm run download : récupère les fichiers officiels dans data/raw (environ 280 Mo).
import { join } from 'node:path'
import { sources, telecharger } from '../lib/import/sources'

const dossier = join(process.cwd(), 'data', 'raw')
for (const source of await sources()) {
  console.log('Téléchargement :', source.fichier)
  await telecharger(source, dossier)
}
console.log('Terminé. Lancez « npm run import ».')
