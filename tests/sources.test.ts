import { describe, expect, it, vi } from 'vitest'
import { sources, telecharger } from '../lib/import/sources'
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const jeu = { resources: [
  { title: 'infomedicament-html-rcp/2026B', url: 'https://static.data.gouv.fr/rcp.csv.gz' },
  { title: 'infomedicament-html-notice/2026A', url: 'https://static.data.gouv.fr/ancien.csv.gz' },
  { title: 'infomedicament-html-notice/2026B', url: 'https://static.data.gouv.fr/notices.csv.gz' },
] }

describe('téléchargement des sources', () => {
  it('liste les quatre fichiers BDPM et la dernière version des notices', async () => {
    const liste = await sources(async () => Response.json(jeu))
    expect(liste.map(s => s.fichier)).toEqual(
      ['CIS_bdpm.txt', 'CIS_CIP_bdpm.txt', 'CIS_COMPO_bdpm.txt', 'CIS_CPD_bdpm.txt', 'notices.csv.gz'])
    expect(liste.at(-1)!.url).toBe('https://static.data.gouv.fr/notices.csv.gz')
  })

  it('ne remplace pas un fichier existant par une réponse en échec', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'dl-'))
    writeFileSync(join(dir, 'a.txt'), 'ancien')
    const obtenir = vi.fn(async () => new Response('fermé', { status: 404 }))
    await expect(telecharger({ fichier: 'a.txt', url: 'https://x/a' }, dir, obtenir)).rejects.toThrow('404')
    expect(readFileSync(join(dir, 'a.txt'), 'utf8')).toBe('ancien')
  })

  it('écrit le fichier reçu, sans laisser de fichier partiel', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'dl-'))
    await telecharger({ fichier: 'a.txt', url: 'https://x/a' }, dir, async () => new Response('neuf'))
    expect(readFileSync(join(dir, 'a.txt'), 'utf8')).toBe('neuf')
    expect(readdirSync(dir)).toEqual(['a.txt'])
  })
})
