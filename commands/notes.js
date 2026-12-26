import { lire } from '../lib/db.js'

export default {
  nom: 'notes',
  categorie: 'Outils',
  desc: 'Afficher vos notes sauvegardées',
  run: async ({ sock, jid, msg, args }) => {
    const toutes = lire('notes', {})
    const noms = Object.keys(toutes)
    if (!noms.length) return sock.sendMessage(jid, { text: 'ℹ️ Aucune note enregistrée.' }, { quoted: msg })
    const liste = Array.isArray(args) ? args : String(args || '').split(/\s+/).filter(Boolean)
    if (liste.length >= 1) {
      const cible = liste[0].toLowerCase()
      if (!toutes[cible]) return sock.sendMessage(jid, { text: `⚠️ Note « ${cible} » introuvable.` }, { quoted: msg })
      return sock.sendMessage(jid, { text: `📝 *${cible}*\n\n${toutes[cible]}` }, { quoted: msg })
    }
    const rendu = noms.map((n) => `• *${n}* : ${toutes[n]}`).join('\n')
    await sock.sendMessage(jid, { text: `📝 *Vos notes :*\n\n${rendu}` }, { quoted: msg })
  }
}
