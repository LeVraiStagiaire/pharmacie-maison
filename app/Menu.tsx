'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Icone, { type NomIcone } from './Icone'

const LIENS: [string, string, NomIcone][] = [
  ['/', 'Ma pharmacie', 'boites'],
  ['/ajouter', 'Ajouter', 'ajouter'],
  ['/chercher', 'Chercher', 'chercher'],
  ['/foyer', 'Foyer', 'foyer'],
]

export default function Menu() {
  const chemin = usePathname()
  return (
    <nav aria-label="Menu principal">
      <div className="marque"><span aria-hidden="true">✚</span> Pharmacie</div>
      {LIENS.map(([href, nom, icone]) => (
        <Link key={href} href={href} aria-current={chemin === href ? 'page' : undefined}>
          <Icone nom={icone} />{nom}
        </Link>
      ))}
    </nav>
  )
}
