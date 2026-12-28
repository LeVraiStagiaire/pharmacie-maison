import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { surOrdonnance } from '../lib/catalogue'
import { openDb } from '../lib/db'
import { importBdpm } from '../lib/import/bdpm'
import { aRacheter, definirAGarder } from '../lib/stock'

const spe = (cis: string) => `${cis}\tMED ${cis}\tcomprimé\torale\tAutorisation active\tx\tCommercialisée\n`

function base(cpd?: string) {
  const dir = mkdtempSync(join(tmpdir(), 'cpd-'))
  writeFileSync(join(dir, 'CIS_bdpm.txt'), ['1', '2', '3', '4', '5'].map(spe).join(''))
  writeFileSync(join(dir, 'CIS_CIP_bdpm.txt'), '1\tx\tboîte\ta\tb\tc\t3400930000001\n')
  writeFileSync(join(dir, 'CIS_COMPO_bdpm.txt'), '1\tcomprimé\t1\tX\t1 g\tun\tSA\t1\n')
  if (cpd) writeFileSync(join(dir, 'CIS_CPD_bdpm.txt'), Buffer.from(cpd, 'latin1'))
  const db = openDb(':memory:')
  importBdpm(db, dir)
  return db
}

const CPD = [
  '1\tliste I',
  '2\tstupéfiants',
  '3\tréservé à l\'usage HOSPITALIER',
  '4\tmédicament nécessitant une surveillance particulière pendant le traitement',
].join('\r\n')

describe('ordonnance', () => {
  it('reconnaît liste I, stupéfiants et réserve hospitalière', () => {
    const db = base(CPD)
    expect(['1', '2', '3'].map(c => surOrdonnance(db, c))).toEqual([true, true, true])
  })
  it('une simple surveillance, ou aucune condition, reste sans ordonnance', () => {
    const db = base(CPD)
    expect([surOrdonnance(db, '4'), surOrdonnance(db, '5')]).toEqual([false, false])
  })
  it('n’affirme rien sans le fichier, ni pour un produit inconnu', () => {
    expect(surOrdonnance(base(), '1')).toBeNull()
    expect(surOrdonnance(base(CPD), '999')).toBeNull()
  })
  it('exclut les médicaments sur ordonnance de « à racheter », même déjà suivis', () => {
    const db = base()
    definirAGarder(db, { cis: '1', nom: 'MED 1' }, true)
    expect(aRacheter(db)).toHaveLength(1)
    db.exec("INSERT INTO meta VALUES ('cpd', '1'); INSERT INTO ordonnance VALUES ('1')")
    expect(aRacheter(db)).toEqual([])
  })
  it('refuse de les ajouter au suivi', () => {
    const db = base(CPD)
    definirAGarder(db, { cis: '1', nom: 'MED 1' }, true)
    definirAGarder(db, { cis: '5', nom: 'MED 5' }, true)
    expect(db.prepare('SELECT cis FROM a_garder').all().map(r => r.cis)).toEqual(['5'])
  })
})
