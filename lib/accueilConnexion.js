import fs from 'fs'
import { lire } from './db.js'
import { police, policeItalique } from './police.js'
import { photo } from './utilisateur.js'

function nomConnecte(sock) {
  const nom = sock.user?.name || sock.user?.verifiedName || sock.authState?.creds?.me?.name
  return String(nom || sock.user?.id?.split(':')[0] || 'UTILISATEUR').toUpperCase()
}

export function texteAccueil(sock, config) {
  const nom = nomConnecte(sock)
  const prive = lire('mode', {}).prive
  const info = (etiquette, valeur) => `│◈├─⋄ ${police(etiquette.padEnd(9))} : ${valeur}`
  return [
    '╭─⧼ ' + police('MELIODAS-INFO') + ' ⧽──┈⊷',
    info('BOT', policeItalique('MELIODAS MD')),
    info('USER', nom),
    info('STATUS', police('CONNECTED') + ' ●'),
    info('VERSION', police('V1.0')),
    info('MODE', police(prive ? 'PRIVATE' : 'PUBLIC')),
    info('PREFIX', config.prefix),
    info('DEV', '𒋲 𝐌𝚵𝐋𝐈𝐎𝐃𝚫𝐒 𝐃𝚵𝐕'),
    info('PROJET', '⚡ 𝐓𝚵𝐂𝐇'),
    '╰──────────────────┈⊷',
    '',
    '╭─⧼ ' + police('WELCOME-MESSAGE') + ' ⧽──┈⊷',
    '│◈├─⋄ ' + police('Bienvenue dans l univers MELIODAS.'),
    '│◈├─⋄ ' + police('Votre connexion a été établie avec succès.'),
    '│◈├─⋄ ' + police('Prépare-vous à explorer mes fonctions.'),
    '╰──────────────────┈⊷',
    '',
    '╭─⧼ ' + police('QUICK-COMMANDS') + ' ⧽──┈⊷',
    '│◈├─⋄ .' + police('menu') + '     » ' + police('voir les commandes'),
    '│◈├─⋄ .' + police('public') + '   » ' + police('mode public'),
    '│◈├─⋄ .' + police('private') + '  » ' + police('mode privé'),
    '╰──────────────────┈⊷',
    '',
    '> ⚡ ᴘᴏᴡᴇʀᴇᴅ ʙʏ',
    '> 𒋲 𝐌𝚵𝐋𝐈𝐎𝐃𝚫𝐒 𝐃𝚵𝐕 ⚡ 𝐓𝚵𝐂𝐇',
    '> © 2026 • ᴍᴇʟɪᴏᴅᴀs ᴍᴅ',
  ].join('\n')
}

export async function envoyerAccueil(sock, jid, config) {
  const texte = texteAccueil(sock, config)
  const moi = sock.user?.id
  let image = null
  const url = moi ? await Promise.race([photo(sock, moi), new Promise((r) => setTimeout(() => r(null), 2000))]) : null
  if (url) image = { url }
  else {
    try {
      image = fs.readFileSync('assets/channel.jpg')
    } catch {}
  }
  if (image) return sock.sendMessage(jid, { image, caption: texte })
  return sock.sendMessage(jid, { text: texte })
}
