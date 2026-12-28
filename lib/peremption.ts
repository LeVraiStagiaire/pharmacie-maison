export const ALERTE_JOURS = 60
export type Etat = 'perime' | 'bientot' | 'ok' | 'inconnue'

/** Date du jour locale au format AAAA-MM-JJ. */
export function aujourdhui(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function etatPeremption(date: string | null, jour = aujourdhui()): Etat {
  if (!date) return 'inconnue'
  if (date < jour) return 'perime'
  const jours = (Date.parse(date) - Date.parse(jour)) / 86_400_000
  return jours <= ALERTE_JOURS ? 'bientot' : 'ok'
}

export function finDeMois(mois: string): string | null {
  const m = /^(\d{4})-(\d{2})$/.exec(mois)
  if (!m) return null
  return new Date(Date.UTC(Number(m[1]), Number(m[2]), 0)).toISOString().slice(0, 10)
}

export function dateFr(date: string | null): string {
  return date ? date.split('-').reverse().join('/') : 'non renseignée'
}
