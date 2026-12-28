import { NextResponse, type NextRequest } from 'next/server'
import { autorise } from './lib/auth'

export function proxy(req: NextRequest) {
  if (autorise(req.headers.get('authorization'), process.env.APP_PASSWORD)) return NextResponse.next()
  return new NextResponse('Mot de passe requis', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Pharmacie", charset="UTF-8"' },
  })
}
