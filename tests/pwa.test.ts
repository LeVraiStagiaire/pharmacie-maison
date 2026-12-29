import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import manifest from '../app/manifest'
import { config } from '../proxy'
import { figer } from '../scripts/demo/statique'

describe('application installable', () => {
  it('déclare un nom, un affichage plein écran et des icônes aux tailles annoncées', () => {
    const m = manifest()
    expect([m.name, m.short_name, m.start_url, m.display]).toEqual(['Pharmacie maison', 'Pharmacie', '/', 'standalone'])
    expect(m.icons!.map(i => [i.sizes, i.purpose])).toEqual([['192x192', 'any'], ['512x512', 'any'], ['512x512', 'maskable']])
    for (const icone of m.icons!) {
      const png = readFileSync(`public${icone.src}`)
      expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`).toBe(icone.sizes)
    }
  })

  it('laisse lire le manifeste et les icônes sans mot de passe, mais rien d’autre', () => {
    const protege = (chemin: string) => new RegExp(`^${config.matcher[0]}$`).test(chemin)
    for (const libre of ['/manifest.webmanifest', '/icones/icone-192.png']) expect(protege(libre)).toBe(false)
    for (const prive of ['/', '/foyer', '/boite/1', '/icones-privees']) expect(protege(prive)).toBe(true)
  })

  it('retire ces liens de la démo, qui ne s’installe pas', () => {
    const html = '<head><link rel="manifest" href="/b/manifest.webmanifest"/><link rel="apple-touch-icon" href="/icones/a.png"/><link rel="stylesheet" href="/b/_next/a.css"/></head><body></body>'
    const page = figer(html, '/b').html
    expect(page).not.toMatch(/manifest|apple-touch-icon/)
    expect(page).toContain('stylesheet')
  })
})
