// npm run import : charge les fichiers de data/raw dans la base.
import { existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { cheminDb, openDb } from '../lib/db'
import { importBdpm } from '../lib/import/bdpm'
import { importNotices } from '../lib/import/notices'
import { afficheur } from '../lib/import/progression'

const dossier = join(process.cwd(), 'data', 'raw')
const db = openDb(cheminDb())
const meta = db.prepare('INSERT OR REPLACE INTO meta VALUES (?, ?)')
const dateDe = (f: string) => statSync(join(dossier, f)).mtime.toISOString().slice(0, 10)

console.log('Import des médicaments…')
console.log('Médicaments :', importBdpm(db, dossier))
meta.run('date_bdpm', dateDe('CIS_bdpm.txt'))

const notices = join(dossier, 'notices.csv.gz')
if (existsSync(notices)) {
  console.log('Import des notices (quelques minutes)…')
  console.log('Notices :', await importNotices(db, notices, afficheur('Notices')))
  meta.run('date_notices', dateDe('notices.csv.gz'))
}
db.close()
