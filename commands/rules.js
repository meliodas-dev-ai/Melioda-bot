import { estGroupe } from '../lib/groupe.js'
import { t } from '../lib/langue.js'
import { lire } from '../lib/db.js'

export default {
  nom: 'rules',
  run: async ({ sock, jid, config }) => {
    if (!estGroupe(jid)) return sock.sendMessage(jid, { text: `⚠️ ${t('__TRAD__Q2V0dGUgY29tbWFuZGUgZm9uY3Rpb25uZSB1bmlxdWVtZW50IGRhbnMgdW4gZ3JvdXBlLg==__')}` })
    const regles = lire(`regles:${jid}`, null)
    if (!regles) {
      return sock.sendMessage(jid, { text: `Aucune règle définie. Un admin peut en ajouter avec ${config.prefix}setrules` })
    }
    await sock.sendMessage(jid, { text: `📜 Règles du groupe\n\n${regles}` })
  },
}
