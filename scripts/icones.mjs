// Dessine les icônes (croix sur fond dégradé, comme le logo) : node scripts/icones.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'

const DEBUT = [0x57, 0xd3, 0xab], FIN = [0x5c, 0xc4, 0xe0], CROIX = [0x05, 0x22, 0x1a]

function bloc(type, donnees) {
  const corps = Buffer.concat([Buffer.from(type), donnees])
  const b = Buffer.alloc(corps.length + 8)
  b.writeUInt32BE(donnees.length, 0)
  corps.copy(b, 4)
  b.writeUInt32BE(crc32(corps), corps.length + 4)
  return b
}

/** `rayon` arrondit les coins ; `croix` est la longueur d'un bras, en part de la largeur. */
function png(taille, { rayon, croix }) {
  const lignes = Buffer.alloc(taille * (taille * 4 + 1))
  const r = rayon * taille, demi = (croix * taille) / 2, epais = demi / 3
  for (let y = 0; y < taille; y++) {
    for (let x = 0; x < taille; x++) {
      const i = y * (taille * 4 + 1) + 1 + x * 4
      const dx = Math.abs(x + 0.5 - taille / 2), dy = Math.abs(y + 0.5 - taille / 2)
      const t = (x + y) / (2 * taille - 2)
      const surCroix = (dx <= epais && dy <= demi) || (dy <= epais && dx <= demi)
      const couleur = surCroix ? CROIX : DEBUT.map((c, k) => Math.round(c + (FIN[k] - c) * t))
      // Distance au coin arrondi, pour un bord lissé.
      const coin = Math.hypot(Math.max(dx - (taille / 2 - r), 0), Math.max(dy - (taille / 2 - r), 0))
      lignes.set([...couleur, r ? Math.round(255 * Math.min(Math.max(r - coin + 0.5, 0), 1)) : 255], i)
    }
  }
  const entete = Buffer.alloc(13)
  entete.writeUInt32BE(taille, 0)
  entete.writeUInt32BE(taille, 4)
  entete.set([8, 6, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloc('IHDR', entete), bloc('IDAT', deflateSync(lignes)), bloc('IEND', Buffer.alloc(0))])
}

mkdirSync('public/icones', { recursive: true })
for (const [nom, taille, forme] of [
  ['icone-192', 192, { rayon: 0.22, croix: 0.62 }],
  ['icone-512', 512, { rayon: 0.22, croix: 0.62 }],
  // Android et iOS découpent eux-mêmes : fond plein, croix au centre.
  ['masquable-512', 512, { rayon: 0, croix: 0.5 }],
  ['apple-180', 180, { rayon: 0, croix: 0.6 }],
]) writeFileSync(`public/icones/${nom}.png`, png(taille, forme))
