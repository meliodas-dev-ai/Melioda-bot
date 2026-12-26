import crypto from 'crypto'

export default {
  nom: 'password',
  categorie: 'Outils',
  desc: 'Générer un mot de passe sécurisé : .password [longueur]',
  run: async ({ sock, jid, msg, args }) => {
    const liste = Array.isArray(args) ? args : String(args || '').split(/\s+/).filter(Boolean)
    let len = parseInt(liste[0], 10)
    if (!Number.isFinite(len) || len < 6) len = 16
    if (len > 64) len = 64
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()-_=+'
    let pass = ''
    for (let i = 0; i < len; i++) pass += chars[crypto.randomInt(0, chars.length)]
    await sock.sendMessage(jid, { text: `🔐 *Mot de passe (${len} car.) :*\n\n\`${pass}\`\n\n⚠️ Ne le partagez avec personne.` }, { quoted: msg })
  }
}
