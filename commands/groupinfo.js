import { estGroupe, estAdmin } from '../lib/groupe.js'
import { t } from '../lib/langue.js'

export default {
  nom: 'groupinfo',
  run: async ({ sock, jid }) => {
    if (!estGroupe(jid)) return sock.sendMessage(jid, { text: `⚠️ ${t('__TRAD__Q2V0dGUgY29tbWFuZGUgZm9uY3Rpb25uZSB1bmlxdWVtZW50IGRhbnMgdW4gZ3JvdXBlLg==__')}` })
    const meta = await sock.groupMetadata(jid)
    const admins = meta.participants.filter(estAdmin).length
    const date = meta.creation ? new Date(meta.creation * 1000).toLocaleDateString('fr-FR') : 'inconnue'
    const texte =
      `👥 *${meta.subject}*\n\n` +
      `Membres : ${meta.participants.length}\n` +
      `Administrateurs : ${admins}\n` +
      `Créé le : ${date}\n\n` +
      `📝 ${meta.desc || 'Aucune description.'}`
    await sock.sendMessage(jid, { text: texte })
  },
}
