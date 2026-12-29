import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { openDb } from '../lib/db'
import { importNotices } from '../lib/import/notices'
import { afficheur } from '../lib/import/progression'

const sortie = (isTTY: boolean) => {
  const ecrits: string[] = []
  return { ecrits, isTTY, write: (s: string) => { ecrits.push(s) } }
}

describe('progression de l’import', () => {
  it('rapporte la part du fichier lue et le nombre de notices, jusqu’à 100 %', async () => {
    const fichier = join(mkdtempSync(join(tmpdir(), 'p-')), 'notices.csv.gz')
    writeFileSync(fichier, gzipSync('cis,notice_html\n1,<p>a</p>\n2,<p>b</p>\n'))
    const vus: [number, number][] = []
    await importNotices(openDb(':memory:'), fichier, (part, n) => vus.push([part, n]))
    expect(vus.at(-1)).toEqual([1, 2])
    expect(vus.every(([part]) => part >= 0 && part <= 1)).toBe(true)
  })

  it('réécrit une seule ligne dans un terminal, et la termine à 100 %', () => {
    const s = sortie(true)
    const afficher = afficheur('Notices', s)
    afficher(0.5, 10)
    afficher(0.501, 11)
    afficher(1, 20)
    expect(s.ecrits).toEqual([
      '\rNotices [##########----------]  50 % · 10',
      '\rNotices [####################] 100 % · 20\n',
    ])
  })

  it('n’écrit qu’une ligne par tranche de 10 % hors terminal', () => {
    const s = sortie(false)
    const afficher = afficheur('Notices', s)
    for (let i = 0; i <= 1000; i++) afficher(i / 1000, i)
    afficher(1, 1000)
    expect(s.ecrits).toHaveLength(11)
    expect(s.ecrits.at(-1)).toBe('Notices 100 % · 1000\n')
  })
})
