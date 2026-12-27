import { langue, changerLangue, t } from '../lib/langue.js'

export default {
  nom: 'lang',
  categorie: 'Admin',
  desc: 'Changer la langue du bot (fr/en)',
  run: async ({ sock, jid, msg, args }) => {
    const val = (Array.isArray(args) ? args[0] : String(args || '').split(/\s+/)[0] || '').toLowerCase()

    if (!val) {
      return sock.sendMessage(jid, {
        text: `🌐 ${t('langue_actuelle')} : *${langue().toUpperCase()}*\n${t('langues_dispo')}`
      }, { quoted: msg })
    }

    if (!['fr', 'en'].includes(val)) {
      return sock.sendMessage(jid, {
        text: `⚠️ ${t('langues_dispo')}`
      }, { quoted: msg })
    }

    changerLangue(val)
    await sock.sendMessage(jid, {
      text: `✅ ${t('langue_changee')}`
    }, { quoted: msg })
  }
}
