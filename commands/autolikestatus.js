import { lire, ecrire } from '../lib/db.js'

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
        { text: `❤️ Auto-like statuts actuellement : *${actuel ? 'ON' : 'OFF'}*\n\nUsage : .autolikestatus on|off` },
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
