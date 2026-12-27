import { lire, ecrire } from '../lib/db.js'
import { t } from '../lib/langue.js'

export default {
  nom: 'delnote',
  categorie: 'Outils',
  desc: 'Supprimer une note : .delnote <nom>',
  run: async ({ sock, jid, msg, args }) => {
    const liste = Array.isArray(args) ? args : String(args || '').split(/\s+/).filter(Boolean)
    if (!liste.length) return sock.sendMessage(jid, { text: `⚠️ ${t('__TRAD__VXNhZ2UgOg==__')} .delnote <nom>` }, { quoted: msg })
    const nomNote = liste[0].toLowerCase()
    const toutes = lire('notes', {})
    if (!toutes[nomNote]) return sock.sendMessage(jid, { text: `⚠️ Note « ${nomNote} » introuvable.` }, { quoted: msg })
    delete toutes[nomNote]
    ecrire('notes', toutes)
    await sock.sendMessage(jid, { text: `🗑️ Note « ${nomNote} » supprimée.` }, { quoted: msg })
  }
}
