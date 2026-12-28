import type { NextConfig } from 'next'

// BASE_PATH ne sert qu'à la démo publiée dans un sous-dossier.
const config: NextConfig = { poweredByHeader: false, basePath: process.env.BASE_PATH || '' }
export default config
