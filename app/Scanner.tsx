'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader'
import { OPTIONS_LECTURE } from '../lib/lecture'
import Icone from './Icone'

prepareZXingModule({ overrides: { locateFile: (p: string, prefixe: string) => (p.endsWith('.wasm') ? '/zxing_reader.wasm' : prefixe + p) } })

/** Photo prise depuis le téléphone : fonctionne en HTTP, sans certificat. */
export default function Scanner({ page }: { page: string }) {
  const router = useRouter()
  const [etat, setEtat] = useState('')

  async function lire(input: HTMLInputElement) {
    const photo = input.files?.[0]
    input.value = ''
    if (!photo) return
    setEtat('Lecture…')
    try {
      const [resultat] = await readBarcodes(photo, OPTIONS_LECTURE)
      if (!resultat?.text) return setEtat('Aucun code lu. Rapprochez-vous du petit carré et évitez les reflets.')
      setEtat('')
      router.push(`${page}?scan=${encodeURIComponent(resultat.text)}`)
    } catch {
      setEtat('La lecture a échoué. Saisissez le code à la main.')
    }
  }

  return (
    <div className="saisie">
      <label className="bouton">
        <Icone nom="photo" />
        Photo du code de la boîte
        <input type="file" accept="image/*" capture="environment" className="invisible" onChange={e => lire(e.currentTarget)} />
      </label>
      <p role="status" className="discret">{etat}</p>
    </div>
  )
}
