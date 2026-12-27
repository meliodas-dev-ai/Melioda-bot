import { lire, ecrire } from '../lib/db.js'
import { t } from '../lib/langue.js'

export default {
  nom: 'autolikestatus',
  categorie: 'Admin',
  desc: 'Activer/désactiver le like automatique des statuts : .autolikestatus on|off',
  run: async ({ sock, jid, msg, args }) => {
    const liste = Array.isArray(args) ? args : String(args || '').split(/\s+/).filter(Boolean)
    const val = (liste[0] || '').toLowerCase()

    if (!['on', 'off'].includes(val)) {
      const actuel = lire('autolikestatus', false)
      return sock.sendMessage(
        jid,
        { text: `❤️ ${t('__TRAD__QXV0by1saWtlIHN0YXR1dHMgYWN0dWVsbGVtZW50__')} : *${actuel ? 'ON' : 'OFF'}*\n\n${t('__TRAD__VXNhZ2UgOg==__')} .autolikestatus on|off` },
        { quoted: msg }
      )
    }

    const actif = val === 'on'
    ecrire('autolikestatus', actif)
    await sock.sendMessage(
      jid,
      { text: `❤️ Auto-like des statuts : *${actif ? 'ACTIVÉ' : 'DÉSACTIVÉ'}*` },
      { quoted: msg }
    )
  }
}
