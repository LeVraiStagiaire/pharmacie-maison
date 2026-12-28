// Sert le moteur de lecture des codes depuis l'application (pas de CDN).
import { copyFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
mkdirSync('public', { recursive: true })
copyFileSync(require.resolve('zxing-wasm/reader/zxing_reader.wasm'), 'public/zxing_reader.wasm')
