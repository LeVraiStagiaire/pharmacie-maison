import { createReadStream, statSync } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { createGunzip, gzipSync } from 'node:zlib'
import { parse } from 'csv-parse'
import type { Db } from '../db'

/** `progression` reçoit la part du fichier déjà lue (de 0 à 1) et le nombre de notices enregistrées. */
export async function importNotices(db: Db, fichier: string, progression?: (part: number, n: number) => void) {
  let n = 0
  const source = createReadStream(fichier)
  const taille = statSync(fichier).size
  const ins = db.prepare('INSERT OR REPLACE INTO document VALUES (?, ?)')
  db.exec('BEGIN')
  try {
    db.exec('DELETE FROM document')
    await pipeline(
      source,
      createGunzip(),
      parse({ columns: true, max_record_size: 50_000_000 }),
      async function (rows: AsyncIterable<Record<string, string>>) {
        for await (const row of rows) {
          if (!row.notice_html) continue
          ins.run(row.cis, gzipSync(row.notice_html))
          n++
          // 100 % seulement quand tout est enregistré.
          progression?.(Math.min(source.bytesRead / taille, 0.99), n)
        }
      },
    )
    if (!n) throw new Error('Aucune notice lue : import annulé.')
    db.exec('COMMIT')
    progression?.(1, n)
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
  return n
}
