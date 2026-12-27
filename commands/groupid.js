import { estGroupe } from '../lib/groupe.js'
import { t } from '../lib/langue.js'

export default {
  nom: 'groupid',
  run: async ({ sock, jid }) => {
    if (!estGroupe(jid)) return sock.sendMessage(jid, { text: `⚠️ ${t('__TRAD__Q2V0dGUgY29tbWFuZGUgZm9uY3Rpb25uZSB1bmlxdWVtZW50IGRhbnMgdW4gZ3JvdXBlLg==__')}` })
    await sock.sendMessage(jid, { text: `🆔 ${jid}` })
  },
}
