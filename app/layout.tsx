import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { getDb } from '../lib/db'
import { dateFr } from '../lib/peremption'
import './globals.css'
import Menu from './Menu'

export const metadata: Metadata = {
  title: 'Pharmacie maison',
  icons: { icon: '/icones/icone-192.png', apple: '/icones/apple-180.png' },
  appleWebApp: { capable: true, title: 'Pharmacie' },
}
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#eef5f2' }, { media: '(prefers-color-scheme: dark)', color: '#0c1311' }],
}
export const dynamic = 'force-dynamic'

export default function Layout({ children }: { children: ReactNode }) {
  const date = getDb().prepare("SELECT valeur FROM meta WHERE cle = 'date_bdpm'").get() as { valeur: string } | undefined
  return (
    <html lang="fr">
      <body>
        <main>
          {children}
          <footer>
            {date
              ? `Source : base de données publique des médicaments et Info Médicament (ANSM, HAS), données du ${dateFr(date.valeur)}.`
              : 'Base des médicaments vide : lancez « npm run import ».'}
            {' '}En cas de doute, demandez à votre pharmacien.
          </footer>
        </main>
        <Menu />
      </body>
    </html>
  )
}
