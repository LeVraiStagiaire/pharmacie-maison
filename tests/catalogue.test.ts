import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { beforeAll, describe, expect, it } from 'vitest'
import { chercher, composition, parCode } from '../lib/catalogue'
import { openDb, type Db } from '../lib/db'
import { importBdpm } from '../lib/import/bdpm'
import { importNotices } from '../lib/import/notices'
import { lireNotice } from '../lib/notice'

let db: Db

beforeAll(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'pharma-'))
  // Mêmes encodages que les fichiers officiels : cp1252 sauf CIS_CIP (UTF-8).
  writeFileSync(join(dir, 'CIS_bdpm.txt'), Buffer.from(
    '60000001\tPARACÉTAMOL TEST 1 g, comprimé\tcomprimé\torale\tAutorisation active\tProcédure nationale\tCommercialisée\t01/01/2000\t\t\t LABO\tNon\r\n', 'latin1'))
  writeFileSync(join(dir, 'CIS_CIP_bdpm.txt'),
    '60000001\t1234567\tplaquette de 8 comprimés\tPrésentation active\tDéclaration\t01/01/2000\t3400930000001\toui\n')
  writeFileSync(join(dir, 'CIS_COMPO_bdpm.txt'), Buffer.from(
    '60000001\tcomprimé\t02202\tPARACÉTAMOL\t1000 mg\tun comprimé\tSA\t1\r\n', 'latin1'))
  const html = '<h2>1. QU\'EST-CE QUE</h2><p>Douleur "forte", fièvre.</p><h2>3. COMMENT PRENDRE ?</h2><h3>Posologie</h3><p onclick="x()">Un comprimé.<script>alert(1)</script><img src="http://x/y.png"></p>\n<h2>4. EFFETS</h2><p>Rares.</p>'
  const q = (s: string) => `"${s.replaceAll('"', '""')}"`
  writeFileSync(join(dir, 'notices.csv.gz'), gzipSync(
    `cis,denomination,notice_html\n60000001,x,${q(html)}\n60000002,sans notice,\n`))
  db = openDb(':memory:')
  importBdpm(db, dir)
  await importNotices(db, join(dir, 'notices.csv.gz'))
})

describe('catalogue', () => {
  it('retrouve une présentation par son CIP13, accents préservés', () => {
    expect(parCode(db, '3400930000001')).toMatchObject({
      cis: '60000001', nom: 'PARACÉTAMOL TEST 1 g, comprimé', libelle: 'plaquette de 8 comprimés',
    })
    expect(parCode(db, '3400000000000')).toBeUndefined()
  })
  it('cherche sans accents par nom ou substance', () => {
    expect(chercher(db, 'paracetamol 1 g').map(r => r.cis)).toEqual(['60000001'])
    expect(chercher(db, 'ibuprofene')).toEqual([])
    expect(chercher(db, '  ')).toEqual([])
  })
  it('donne la composition', () => {
    expect(composition(db, '60000001')).toEqual([{ substance: 'PARACÉTAMOL', dosage: '1000 mg', reference: 'un comprimé' }])
  })
  it('extrait la posologie et nettoie le HTML', () => {
    const n = lireNotice(db, '60000001')!
    expect(n.posologie).toContain('Un comprimé.')
    expect(n.posologie).not.toContain('Rares')
    expect(n.posologie).not.toContain('Douleur')
    expect(n.complete).not.toMatch(/script|onclick|<img|alert/)
    expect(lireNotice(db, '60000002')).toBeUndefined()
  })
})
