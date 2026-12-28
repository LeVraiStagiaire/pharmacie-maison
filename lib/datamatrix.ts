// Lecture d'un code de boîte : DataMatrix GS1, EAN-13 ou code libre.
export type Scan = { code: string; expiry?: string; lot?: string; serial?: string }

const GS = '\x1d'
const FIXES: Record<string, number> = { '01': 14, '17': 6 }

function dateGs1(v: string): string | undefined {
  const an = 2000 + Number(v.slice(0, 2))
  const mois = Number(v.slice(2, 4))
  let jour = Number(v.slice(4, 6))
  if (mois < 1 || mois > 12) return
  const fin = new Date(Date.UTC(an, mois, 0)).getUTCDate()
  if (jour === 0) jour = fin
  if (jour > fin) return
  return `${an}-${String(mois).padStart(2, '0')}-${String(jour).padStart(2, '0')}`
}

export function parseScan(brut: string): Scan {
  let s = brut.trim().replace(/^\][a-zA-Z]\d/, '')
  while (s.startsWith(GS)) s = s.slice(1)
  if (s.startsWith('(')) {
    s = s.replace(/\((\d\d)\)([^(]*)/g, (_, ai, v) => ai + v + (ai in FIXES ? '' : GS))
  }
  if (!/^01\d{14}/.test(s) && !s.includes(GS) && !/^(17\d{6}|10|21).*01\d{14}/.test(s)) return { code: s }

  const champs: Record<string, string> = {}
  let i = 0
  while (i + 2 <= s.length) {
    const ai = s.slice(i, i + 2)
    i += 2
    let fin: number
    if (ai in FIXES) fin = i + FIXES[ai]
    else if (ai === '10' || ai === '21') {
      const sep = s.indexOf(GS, i)
      fin = sep < 0 ? s.length : sep
    } else break
    champs[ai] = s.slice(i, fin)
    i = s[fin] === GS ? fin + 1 : fin
  }
  const gtin = champs['01']
  if (!gtin) return { code: brut.trim() }
  const scan: Scan = { code: gtin.startsWith('0') ? gtin.slice(1) : gtin }
  const expiry = champs['17'] && dateGs1(champs['17'])
  if (expiry) scan.expiry = expiry
  if (champs['10']) scan.lot = champs['10']
  if (champs['21']) scan.serial = champs['21']
  return scan
}
