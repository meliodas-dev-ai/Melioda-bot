const unites = { s: 1000, m: 60000, h: 3600000, j: 86400000 }

export default {
  nom: 'remind',
  categorie: 'Outils',
  desc: 'Créer un rappel : .remind 10m Appeler Paul',
  run: async ({ sock, jid, msg, args }) => {
    const liste = Array.isArray(args) ? args : String(args || '').split(/\s+/).filter(Boolean)
    if (liste.length < 2) {
      return sock.sendMessage(jid, { text: `⚠️ ${t('__TRAD__VXNhZ2UgOg==__')} .remind <durée> <texte>\nExemple : .remind 10m Appeler Paul` }, { quoted: msg })
    }
    const dureeTxt = liste[0].toLowerCase()
    const match = dureeTxt.match(/^(\d+)([smhj])$/)
    if (!match) {
      return sock.sendMessage(jid, { text: '⚠️ Durée invalide. Exemples : 30s, 5m, 2h, 1j' }, { quoted: msg })
    }
    const ms = Number(match[1]) * unites[match[2]]
    if (ms > 7 * 24 * 3600000) {
      return sock.sendMessage(jid, { text: '⚠️ Rappel limité à 7 jours maximum.' }, { quoted: msg })
    }
    const texte = liste.slice(1).join(' ')
    await sock.sendMessage(jid, { text: `⏰ Rappel programmé dans ${dureeTxt} : ${texte}` }, { quoted: msg })
    setTimeout(() => {
      sock.sendMessage(jid, { text: `⏰ *RAPPEL* : ${texte}`, mentions: [msg.key.participant || msg.key.remoteJid] }).catch(() => {})
    }, ms)
  }
}
