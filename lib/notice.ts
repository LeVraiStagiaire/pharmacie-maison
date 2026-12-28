import { gunzipSync } from 'node:zlib'
import sanitizeHtml from 'sanitize-html'
import type { Db } from './db'

/** HTML venu de l'extérieur : seules des balises de texte, sans aucun attribut. */
const nettoyer = (html: string) =>
  sanitizeHtml(html, {
    allowedTags: ['h2', 'h3', 'h4', 'h5', 'p', 'ul', 'ol', 'li', 'strong', 'em', 'u', 'br', 'sub', 'sup', 'table', 'thead', 'tbody', 'tr', 'th', 'td'],
    allowedAttributes: { td: ['colspan', 'rowspan'], th: ['colspan', 'rowspan'] },
  })

export function lireNotice(db: Db, cis: string) {
  const row = db.prepare('SELECT notice FROM document WHERE cis = ?').get(cis) as { notice: Uint8Array } | undefined
  if (!row) return
  const complete = nettoyer(gunzipSync(row.notice).toString('utf8'))
  return { complete, posologie: section3(complete) }
}

/** Section 3, « Comment prendre / utiliser » : titrée en h2 (notices françaises) ou h3 (européennes). */
function section3(html: string): string | undefined {
  const titre = (n: number) => new RegExp(`<h[23]>\\s*(<[^>]+>\\s*)*${n}\\s*\\.`)
  const debut = html.search(titre(3))
  if (debut < 0) return
  const reste = html.slice(debut)
  const fin = reste.search(titre(4))
  return fin < 0 ? reste : reste.slice(0, fin)
}
