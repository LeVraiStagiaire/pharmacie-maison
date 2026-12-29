import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Pharmacie maison',
    short_name: 'Pharmacie',
    description: 'La pharmacie de la maison : boîtes, péremptions, rangements et notices.',
    lang: 'fr',
    start_url: '/',
    display: 'standalone',
    background_color: '#0c1311',
    theme_color: '#0c1311',
    icons: [
      { src: '/icones/icone-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icones/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icones/masquable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
