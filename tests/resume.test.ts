import { describe, expect, it, vi } from 'vitest'
import { autorise } from '../lib/auth'
import { openDb } from '../lib/db'
import { envoyerSiDu, resume } from '../lib/resume'
import { ajouterBoite, chercherBoites } from '../lib/stock'

const jour = '2026-12-28'

describe('recherche dans mes boîtes', () => {
  it('trouve par nom ou substance, sans accents', () => {
    const db = openDb(':memory:')
    db.prepare('INSERT INTO composition VALUES (?, ?, ?, ?)').run('1', 'PARACÉTAMOL', '1 g', 'x')
    ajouterBoite(db, { nom: 'DOLIPRANE', cis: '1' })
    ajouterBoite(db, { nom: 'Pansements' })
    expect(chercherBoites(db, 'paracetamol').map(b => b.nom)).toEqual(['DOLIPRANE'])
    expect(chercherBoites(db, 'panse').map(b => b.nom)).toEqual(['Pansements'])
    expect(chercherBoites(db, '')).toEqual([])
  })
})

describe('résumé par e-mail', () => {
  it('rien à dire, pas de message', () => {
    const db = openDb(':memory:')
    ajouterBoite(db, { nom: 'ok', peremption: '2029-01-31' })
    expect(resume(db, jour)).toBeNull()
  })

  it('liste les périmés et les proches', () => {
    const db = openDb(':memory:')
    ajouterBoite(db, { nom: 'Vieux', peremption: '2026-01-31' })
    ajouterBoite(db, { nom: 'Proche', peremption: '2027-01-31' })
    const r = resume(db, jour)!
    expect(r.sujet).toContain('2')
    expect(r.texte).toMatch(/Périmés[\s\S]*Vieux — 31\/01\/2026[\s\S]*Bientôt[\s\S]*Proche/)
  })

  it('au plus un envoi tous les 7 jours, et un échec sera retenté', async () => {
    const db = openDb(':memory:')
    ajouterBoite(db, { nom: 'Vieux', peremption: '2026-01-31' })
    const envoyer = vi.fn().mockRejectedValueOnce(new Error('smtp')).mockResolvedValue(undefined)
    await expect(envoyerSiDu(db, envoyer, jour)).rejects.toThrow('smtp')
    expect(await envoyerSiDu(db, envoyer, jour)).toBe(true)
    expect(await envoyerSiDu(db, envoyer, '2027-01-03')).toBe(false)
    expect(await envoyerSiDu(db, envoyer, '2027-01-04')).toBe(true)
    expect(envoyer).toHaveBeenCalledTimes(3)
  })
})

describe('mot de passe du foyer', () => {
  const entete = (mdp: string) => `Basic ${Buffer.from(`foyer:${mdp}`).toString('base64')}`
  it('laisse passer sans mot de passe configuré', () => {
    expect(autorise(null, undefined)).toBe(true)
  })
  it('exige le bon mot de passe, accents et deux-points compris', () => {
    expect(autorise(entete('é:secret'), 'é:secret')).toBe(true)
    expect(autorise(entete('faux'), 'é:secret')).toBe(false)
    expect(autorise(null, 'x')).toBe(false)
    expect(autorise('Basic %%%', 'x')).toBe(false)
  })
})
