// Transformation d'une page servie en page fixe, pour GitHub Pages.
const BANDEAU = '<p class="demo">Démo en lecture seule, avec des données d’exemple. Rien n’est enregistré. <a href="https://github.com/LeVraiStagiaire/pharmacie-maison">Installer chez vous</a></p>'

/** Adresse dans le site fixe, ou `null` si ce n'est pas une page de l'application. */
export function adresseStatique(href: string, base: string): string | null {
  const [chemin, requete] = href.split('#')[0].split('?')
  if (chemin !== base && !chemin.startsWith(`${base}/`)) return null
  if (chemin.startsWith(`${base}/_next/`)) return null
  const dossier = `${chemin.replace(/\/$/, '')}/`
  if (!requete) return dossier
  // Un nom de dossier lisible et valable sur tout système de fichiers.
  const nom = requete.replace(/%([0-9a-f]{2})/gi, '$1').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase()
  return `${dossier}v-${nom.slice(0, 80)}/`
}

export function figer(source: string, base: string) {
  const liens: string[] = []
  const html = source
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '')
    .replace(/<link[^>]*as="script"[^>]*>/g, '')
    // La démo ne s'installe pas.
    .replace(/<link[^>]*rel="(manifest|icon|apple-touch-icon)"[^>]*>/g, '')
    .replace(/<(input|select|button)\b/g, '<$1 disabled=""')
    .replace(/<a\b[^>]*?href="([^"]*)"/g, (balise, brut: string) => {
      const href = brut.replaceAll('&amp;', '&')
      const cible = adresseStatique(href, base)
      if (!cible) return balise
      liens.push(href)
      return balise.replace(`href="${brut}"`, `href="${cible}"`)
    })
    .replace(/<body([^>]*)>/, `<body$1>${BANDEAU}`)
  return { html, liens }
}
