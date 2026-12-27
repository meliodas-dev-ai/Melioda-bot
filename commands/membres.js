import { estGroupe, estAdmin } from '../lib/groupe.js'
import { t } from '../lib/langue.js'

export default {
  nom: 'membres',
  run: async ({ sock, jid }) => {
    if (!estGroupe(jid)) return sock.sendMessage(jid, { text: `⚠️ ${t('__TRAD__Q2V0dGUgY29tbWFuZGUgZm9uY3Rpb25uZSB1bmlxdWVtZW50IGRhbnMgdW4gZ3JvdXBlLg==__')}` })
    const meta = await sock.groupMetadata(jid)
    const admins = meta.participants.filter(estAdmin).length
    await sock.sendMessage(jid, {
      text: `👥 ${meta.subject}\n\nMembres : ${meta.participants.length}\nAdministrateurs : ${admins}\nNon-administrateurs : ${meta.participants.length - admins}`,
    })
  },
}
