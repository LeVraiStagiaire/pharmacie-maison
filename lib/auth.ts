/** Authentification « Basic » avec un mot de passe unique ; le nom d'utilisateur est libre. */
export function autorise(entete: string | null, motDePasse: string | undefined): boolean {
  if (!motDePasse) return true
  if (!entete?.startsWith('Basic ')) return false
  try {
    const octets = Uint8Array.from(atob(entete.slice(6)), c => c.charCodeAt(0))
    const texte = new TextDecoder().decode(octets)
    return texte.slice(texte.indexOf(':') + 1) === motDePasse
  } catch {
    return false
  }
}
