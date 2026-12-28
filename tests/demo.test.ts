import { describe, expect, it } from 'vitest'
import { adresseStatique, figer } from '../scripts/demo/statique'

const B = '/pharmacie-maison'

describe('adresses de la démo statique', () => {
  it('transforme chaque page en dossier, paramètres compris', () => {
    expect(adresseStatique(`${B}`, B)).toBe(`${B}/`)
    expect(adresseStatique(`${B}/foyer`, B)).toBe(`${B}/foyer/`)
    expect(adresseStatique(`${B}?lieu=1`, B)).toBe(`${B}/v-lieu-1/`)
    expect(adresseStatique(`${B}/ajouter?scan=%1D01&cis=2`, B)).toBe(`${B}/ajouter/v-scan-1d01-cis-2/`)
  })
  it('laisse les liens extérieurs et les fichiers', () => {
    expect(adresseStatique('https://exemple.org/a', B)).toBeNull()
    expect(adresseStatique(`${B}/_next/static/a.css`, B)).toBeNull()
  })
})

describe('page figée', () => {
  const html = `<html><head><link rel="preload" as="script" href="${B}/_next/a.js"/></head><body><script>x()</script><a href="${B}/ajouter?cis=1&amp;q=a">A</a><form action=""><input name="n"/><button>OK</button></form></body></html>`
  const page = figer(html, B)

  it('retire les scripts, désactive la saisie et annonce la démo', () => {
    expect(page.html).not.toMatch(/<script|as="script"/)
    expect(page.html).toContain('<input disabled="" name="n"/>')
    expect(page.html).toContain('<button disabled="">')
    expect(page.html).toContain('Démo en lecture seule')
  })
  it('réécrit les liens et les signale à visiter', () => {
    expect(page.html).toContain(`href="${B}/ajouter/v-cis-1-q-a/"`)
    expect(page.liens).toEqual([`${B}/ajouter?cis=1&q=a`])
  })
})
