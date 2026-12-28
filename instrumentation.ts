export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const { verifierAlertes } = await import('./lib/mail')
  const verifier = () => verifierAlertes().catch(e => console.error('E-mail d’alerte non envoyé :', e.message))
  verifier()
  setInterval(verifier, 6 * 3600_000).unref()
}
