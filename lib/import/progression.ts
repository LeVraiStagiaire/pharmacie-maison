type Sortie = { write(texte: string): unknown; isTTY?: boolean }

/** Dans un terminal, une barre réécrite sur place ; ailleurs (journal), une ligne tous les 10 %. */
export function afficheur(libelle: string, sortie: Sortie = process.stdout) {
  let dernier = -1
  return (part: number, n: number) => {
    const pourcent = Math.floor(part * 100)
    const palier = sortie.isTTY ? pourcent : Math.floor(pourcent / 10)
    if (palier === dernier) return
    dernier = palier
    if (!sortie.isTTY) return void sortie.write(`${libelle} ${pourcent} % · ${n}\n`)
    const pleins = Math.floor(pourcent / 5)
    const barre = '#'.repeat(pleins) + '-'.repeat(20 - pleins)
    sortie.write(`\r${libelle} [${barre}] ${String(pourcent).padStart(3)} % · ${n}${pourcent === 100 ? '\n' : ''}`)
  }
}
