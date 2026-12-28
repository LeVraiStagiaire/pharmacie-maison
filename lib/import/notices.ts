import { createReadStream } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { createGunzip, gzipSync } from 'node:zlib'
import { parse } from 'csv-parse'
import type { Db } from '../db'

export async function importNotices(db: Db, fichier: string) {
  let n = 0
  const ins = db.prepare('INSERT OR REPLACE INTO document VALUES (?, ?)')
  db.exec('BEGIN')
  try {
    db.exec('DELETE FROM document')
    await pipeline(
      createReadStream(fichier),
      createGunzip(),
      parse({ columns: true, max_record_size: 50_000_000 }),
      async function (rows: AsyncIterable<Record<string, string>>) {
        for await (const row of rows) {
          if (!row.notice_html) continue
          ins.run(row.cis, gzipSync(row.notice_html))
          n++
        }
      },
    )
    if (!n) throw new Error('Aucune notice lue : import annulé.')
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
  return n
}
