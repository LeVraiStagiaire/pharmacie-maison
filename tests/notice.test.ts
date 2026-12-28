import { gzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { openDb } from '../lib/db'
import { lireNotice } from '../lib/notice'

const notice = (html: string) => {
  const db = openDb(':memory:')
  db.prepare('INSERT INTO document VALUES (?, ?)').run('1', gzipSync(html))
  return lireNotice(db, '1')!
}

describe('posologie des notices européennes', () => {
  it('reconnaît la section 3 titrée en h3 et s’arrête à la section 4', () => {
    const n = notice('<p>3. Comment prendre X</p><h3>2. Avant</h3><p>a</p><h3>3. Comment prendre X</h3><p>dose</p><h3>Si vous oubliez</h3><p>oubli</p><h3><strong>4.</strong> Effets</h3><p>effets</p>')
    expect(n.posologie).toContain('dose')
    expect(n.posologie).toContain('oubli')
    expect(n.posologie).not.toContain('effets')
    expect(n.posologie).not.toContain('Avant')
  })
  it('ne renvoie rien quand la section 3 est absente', () => {
    expect(notice('<h2>1. Objet</h2><p>x</p>').posologie).toBeUndefined()
  })
})
