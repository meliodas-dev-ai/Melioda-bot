import { lire, ecrire } from '../lib/db.js'
import { t } from '../lib/langue.js'

export default {
  nom: 'note',
  categorie: 'Outils',
  desc: 'Sauvegarder une note : .note <nom> <contenu>',
  run: async ({ sock, jid, msg, args }) => {
    const liste = Array.isArray(args) ? args : String(args || '').split(/\s+/).filter(Boolean)
    if (liste.length < 2) {
      return sock.sendMessage(jid, { text: `⚠️ ${t('__TRAD__VXNhZ2UgOg==__')} .note <nom> <contenu>` }, { quoted: msg })
    }
    const nomNote = liste[0].toLowerCase()
    const contenu = liste.slice(1).join(' ')
    const toutes = lire('notes', {})
    toutes[nomNote] = contenu
    ecrire('notes', toutes)
    await sock.sendMessage(jid, { text: `✅ Note « ${nomNote} » enregistrée.` }, { quoted: msg })
  }
}
