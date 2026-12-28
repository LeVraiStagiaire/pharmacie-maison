/** Minuscules sans accents, pour la recherche. */
export function normaliser(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}
