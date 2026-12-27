import { estGroupe, estAdmin, jidDe, numeroDe } from '../lib/groupe.js'
import { t } from '../lib/langue.js'

export default {
  nom: 'admins',
  run: async ({ sock, jid }) => {
    if (!estGroupe(jid)) return sock.sendMessage(jid, { text: `⚠️ ${t('__TRAD__Q2V0dGUgY29tbWFuZGUgZm9uY3Rpb25uZSB1bmlxdWVtZW50IGRhbnMgdW4gZ3JvdXBlLg==__')}` })
    const meta = await sock.groupMetadata(jid)
    const liste = meta.participants.filter(estAdmin)
    const texte = '👑 *Administrateurs*\n\n' + liste.map((p) => '• @' + numeroDe(jidDe(p))).join('\n')
    await sock.sendMessage(jid, { text: texte, mentions: liste.map(jidDe) })
  },
}
