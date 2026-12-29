import { NextResponse, type NextRequest } from 'next/server'
import { autorise } from './lib/auth'

export function proxy(req: NextRequest) {
  if (autorise(req.headers.get('authorization'), process.env.APP_PASSWORD)) return NextResponse.next()
  return new NextResponse('Mot de passe requis', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Pharmacie", charset="UTF-8"' },
  })
}

// Le navigateur lit le manifeste et les icônes sans envoyer le mot de passe ; ils ne disent rien du foyer.
export const config = { matcher: ['/((?!manifest\\.webmanifest$|icones/).*)'] }
