import crypto from 'crypto'
import { t } from '../lib/langue.js'

export default {
  nom: 'hash',
  categorie: 'Outils',
  desc: 'Calculer le hash MD5 / SHA256 d’un texte',
  run: async ({ sock, jid, msg, args }) => {
    const texte = Array.isArray(args) ? args.join(' ') : String(args || '')
    if (!texte) return sock.sendMessage(jid, { text: `⚠️ ${t('__TRAD__VXNhZ2UgOg==__')} .hash <texte>` }, { quoted: msg })
    const md5 = crypto.createHash('md5').update(texte).digest('hex')
    const sha256 = crypto.createHash('sha256').update(texte).digest('hex')
    await sock.sendMessage(jid, { text: `🧮 *Hash*\n\nMD5 :\n\`${md5}\`\n\nSHA256 :\n\`${sha256}\`` }, { quoted: msg })
  }
}
