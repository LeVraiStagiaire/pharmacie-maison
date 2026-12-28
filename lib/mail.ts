import nodemailer from 'nodemailer'
import { getDb } from './db'
import { envoyerSiDu } from './resume'

export async function verifierAlertes() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, ALERTE_EMAIL } = process.env
  if (!SMTP_HOST || !ALERTE_EMAIL) return
  const port = Number(SMTP_PORT ?? 587)
  const transport = nodemailer.createTransport({
    host: SMTP_HOST, port, secure: port === 465, requireTLS: port !== 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD } : undefined,
  })
  await envoyerSiDu(getDb(), m =>
    transport.sendMail({ from: SMTP_USER ?? ALERTE_EMAIL, to: ALERTE_EMAIL, subject: m.sujet, text: m.texte }))
}
