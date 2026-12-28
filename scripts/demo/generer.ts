// npm run demo : construit la visite en lecture seule dans demo-site/.
import { spawn, spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parCode, presentations } from '../../lib/catalogue'
import { openDb } from '../../lib/db'
import { importBdpm } from '../../lib/import/bdpm'
import * as stock from '../../lib/stock'
import { adresseStatique, figer } from './statique'

const BASE = '/pharmacie-maison'
const PORT = 3999
const SITE = 'demo-site'
const BASE_DB = join('.demo', 'demo.db')

// Base d'exemple : les péremptions sont relatives à aujourd'hui.
rmSync('.demo', { recursive: true, force: true })
const db = openDb(BASE_DB)
importBdpm(db, join('demo', 'data'))
const dans = (mois: number) => {
  const d = new Date()
  return new Date(Date.UTC(d.getFullYear(), d.getMonth() + mois + 1, 0)).toISOString().slice(0, 10)
}
db.prepare("INSERT INTO meta VALUES ('date_bdpm', '2026-12-28')").run()
const sdb = stock.ajouterEmplacement(db, 'Salle de bain')
const cuisine = stock.ajouterEmplacement(db, 'Cuisine')
const medicaments = db.prepare('SELECT cis, nom FROM specialite ORDER BY nom').all() as { cis: string; nom: string }[]
medicaments.forEach(({ cis, nom }, i) => {
  stock.ajouterBoite(db, {
    cis, nom, cip13: presentations(db, cis)[0]?.cip13, peremption: dans([14, -3, 1, 20, 9][i % 5]),
    emplacementId: i % 2 ? cuisine : sdb, quantite: 4 + i * 2,
  })
})
const doliprane = medicaments.find(m => m.nom.startsWith('DOLIPRANE'))!
stock.definirAGarder(db, doliprane, true)
// Une seconde boîte, déjà ouverte : montre l'avertissement.
stock.ajouterBoite(db, {
  cis: doliprane.cis, nom: doliprane.nom, peremption: dans(10), emplacementId: sdb, quantite: 3, entamee: true,
})
stock.definirAGarder(db, { nom: 'Pansements' }, true)
stock.ajouterTraitement(db, { membreId: stock.ajouterMembre(db, 'Camille'), nom: 'Vitamine D', note: 'Une fois par semaine' })
const exemple = parCode(db, presentations(db, doliprane.cis)[0].cip13)!
db.close()

const env = { ...process.env, BASE_PATH: BASE, PHARMACIE_DB: BASE_DB, APP_PASSWORD: '', SMTP_HOST: '' }
const next = join('node_modules', 'next', 'dist', 'bin', 'next')
spawnSync(process.execPath, ['scripts/copy-wasm.mjs'], { stdio: 'inherit' })
if (spawnSync(process.execPath, [next, 'build'], { stdio: 'inherit', env }).status) process.exit(1)
const serveur = spawn(process.execPath, [next, 'start', '-H', '127.0.0.1', '-p', String(PORT)], { env, stdio: 'inherit' })

try {
  const racine = `http://127.0.0.1:${PORT}`
  for (let essai = 0; ; essai++) {
    try { await fetch(racine + BASE); break } catch (e) {
      if (essai > 50) throw e
      await new Promise(r => setTimeout(r, 200))
    }
  }

  rmSync(SITE, { recursive: true, force: true })
  const scan = encodeURIComponent(`01${'0' + exemple.cip13}17${dans(18).slice(2).replaceAll('-', '')}10DEMO1`)
  const aVisiter = [BASE, `${BASE}/ajouter`, `${BASE}/chercher`, `${BASE}/foyer`, `${BASE}/ajouter?scan=${scan}`,
    `${BASE}/chercher?q=paracetamol`]
  const vues = new Set<string>()
  for (let i = 0; i < aVisiter.length; i++) {
    const cible = adresseStatique(aVisiter[i], BASE)!
    if (vues.has(cible)) continue
    vues.add(cible)
    const reponse = await fetch(racine + aVisiter[i])
    if (!reponse.ok) throw new Error(`${aVisiter[i]} : erreur ${reponse.status}`)
    const page = figer(await reponse.text(), BASE)
    aVisiter.push(...page.liens)
    const dossier = join(SITE, cible.slice(BASE.length))
    mkdirSync(dossier, { recursive: true })
    writeFileSync(join(dossier, 'index.html'), page.html)
  }
  cpSync(join('.next', 'static'), join(SITE, '_next', 'static'), { recursive: true })
  writeFileSync(join(SITE, '.nojekyll'), '')
  console.log(`Démo : ${vues.size} pages dans ${SITE}/`)
} finally {
  serveur.kill()
}
