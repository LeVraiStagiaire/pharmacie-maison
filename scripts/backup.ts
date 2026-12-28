// npm run backup : copie cohérente de la base, même serveur allumé.
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { cheminDb, openDb } from '../lib/db'

const dossier = join(process.cwd(), 'data', 'sauvegardes')
mkdirSync(dossier, { recursive: true })
const cible = join(dossier, `pharmacie-${new Date().toISOString().replace(/[:.]/g, '-')}.db`)
const db = openDb(cheminDb())
db.prepare('VACUUM INTO ?').run(cible)
db.close()
console.log('Sauvegarde :', cible)
