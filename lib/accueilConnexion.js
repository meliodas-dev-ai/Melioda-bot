import fs from 'fs'
import { lire } from './db.js'
import { police, policeItalique } from './police.js'
import { photo } from './utilisateur.js'

function nomConnecte(sock) {
  const nom = sock.user?.name || sock.user?.verifiedName || sock.authState?.creds?.me?.name
  return String(nom || sock.user?.id?.split(':')[0] || 'UTILISATEUR').toUpperCase()
}

export function texteAccueil(sock, config) {
  const numero = String(sock.user?.id || '').split(':')[0]
  return [
    '╭━━━ ⟦ 𝐌ᴇʟɪᴏᴅᴀs-𝐈ɴғᴏ ⟧ ━━━╮',
    '│',
    '│  ◈ 𝙱𝙾𝚃      : 🤖 𝐌ᴇʟɪᴏᴅᴀs 𝐌ᴅ',
    '│  ◈ 𝚄𝚂𝙴𝚁     : @' + numero,
    '│  ◈ 𝚂𝚃𝙰𝚃𝚄𝚂   : 𝙲𝙾𝙽𝙽𝙴𝙲𝚃𝙴𝙳 ●',
    '│',
    '╰━━━━━━━━━━━━━━━━━━━━━━╯',
    '',
    '╭━━━ ⟦ 𝐖ᴇʟᴄᴏᴍᴇ ⟧ ━━━╮',
    '│',
    '│  ◈ 𝙱𝙸𝙴𝙽𝚅𝙴𝙽𝚄𝙴 𝙳𝙰𝙽𝚂',
    "│     𝐋'ᴜɴɪᴠᴇʀs 𝐌ᴇʟɪᴏᴅᴀs.",
    '│',
    '│  ◈ 𝚃𝚊𝚙𝚎 .𝚖𝚎𝚗𝚞 𝚙𝚘𝚞𝚛 𝚌𝚘𝚖𝚖𝚎𝚗𝚌𝚎𝚛.',
    '│',
    '╰━━━━━━━━━━━━━━━━━━━━━━╯',
    '> ⚡ ᴘᴏᴡᴇʀᴇᴅ ʙʏ',
    '> 𒋲 𝐌𝚵𝐋𝐈𝐎𝐃𝚫𝐒 𝐃𝚵𝐕 ⚡ 𝐓𝚵𝐂𝐇  ©',
  ].join('\n')
}

export async function envoyerAccueil(sock, jid, config) {
  const texte = texteAccueil(sock, config)
  const jidMoi = sock.user?.id ? sock.user.id.split(':')[0] + '@s.whatsapp.net' : null
  const moi = sock.user?.id
  let image = null
  const url = moi ? await Promise.race([photo(sock, moi), new Promise((r) => setTimeout(() => r(null), 2000))]) : null
  if (url) image = { url }
  else {
    try {
      image = fs.readFileSync('assets/channel.jpg')
    } catch {}
  }
  if (image) return sock.sendMessage(jid, { image, caption: texte, mentions: jidMoi ? [jidMoi] : [], sendBrut: true })
  return sock.sendMessage(jid, { text: texte, mentions: jidMoi ? [jidMoi] : [], sendBrut: true })
}
