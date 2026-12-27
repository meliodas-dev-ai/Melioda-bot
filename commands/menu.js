import fs from 'fs'
import { stylePro } from '../lib/stylePro.js'
import { lire } from '../lib/db.js'
import { categories } from '../lib/categories.js'
import { t, langue } from '../lib/langue.js'

const SOUS = [
  ['group', 'GROUP MENU'],
  ['user', 'USER MENU'],
  ['tools', 'TOOLS'],
  ['search', 'SEARCH'],
  ['game', 'FUN & GAMES'],
  ['text', 'TEXT TOOLS'],
  ['date', 'TIME & DATE'],
  ['media', 'STICKERS'],
  ['info', 'BOT INFO'],
  ['owner', 'ADMIN TOOLS'],
]
const SYNONYMES = {
  groups: 'group', games: 'game', fun: 'game', time: 'date', sticker: 'media', stickers: 'media',
  admin: 'owner', bot: 'info', users: 'user',
}
const PIED = ['> ⚡ ᴘᴏᴡᴇʀᴇᴅ ʙʏ', '> 𒋲 𝐌𝚵𝐋𝐈𝐎𝐃𝚫𝐒 𝐃𝚵𝐕 ⚡ 𝐓𝚵𝐂𝐇  ©']

function bloc(icone, titre, commandes) {
  const corps = commandes
    .map((c, i) => `${i === commandes.length - 1 ? '┗' : '┣'}⸙ ${stylePro(c)}`)
    .join('\n')
  return `╭━━━⟢〔 ${icone} *${stylePro(titre)}* 〕\n┃\n${corps}\n╰━━━━━━━━━━━━━━━━━━━━━━\n\n`
}

export default {
  nom: 'menu',
  alias: ['commands', 'groupmenu', 'usermenu', 'toolsmenu', 'searchmenu', 'gamemenu', 'textmenu', 'datemenu', 'mediamenu', 'infomenu', 'ownermenu', 'allmenu'],
  run: async ({ sock, jid, commandes, config, args, nom }) => {
    const noms = [...new Set([...commandes.values()].map((c) => c.nom))]
    const connus = new Set(categories.flatMap((c) => c[2]))
    const autres = noms.filter((n) => !connus.has(n)).sort()
    const cats = autres.length ? [...categories, ['✨', 'OTHERS', autres]] : categories
    const present = (liste) => liste.filter((n) => {
      if (noms.includes(n)) return true
      if (/^gpt\d+$/.test(n) && noms.includes('gpt')) return true
      return false
    }).sort((a, b) => {
      const na = Number((a.match(/^gpt(\d+)$/) || [])[1] || 0)
      const nb = Number((b.match(/^gpt(\d+)$/) || [])[1] || 0)
      if (na && nb) return na - nb
      return a.localeCompare(b)
    })
    const p = config.prefix

    const tape = String(nom || '').toLowerCase()
    let cle = ''
    if (tape === 'allmenu') cle = 'all'
    else if (tape.endsWith('menu') && tape !== 'menu') cle = tape.slice(0, -4)
    else cle = String(args[0] || '').toLowerCase()
    cle = SYNONYMES[cle] || cle

    const numero = String(sock.user?.id || '').split(':')[0]
    const mentions = numero ? [numero + '@s.whatsapp.net'] : []
    const prive = lire('mode', {}).prive

    let t = '╭─⧼ *𝐌ᴇʟɪᴏᴅᴀs ᴍᴇɴᴜ* ⧽──┈⊷\n'
    t += `│◈├─⋄ 𝙱𝙾𝚃       : 🤖 *𝐌ᴇʟɪᴏᴅᴀs 𝐌ᴅ*\n`
    t += `│◈├─⋄ 𝚄𝚂𝙴𝚁      : ${numero ? '@' + numero : 'UTILISATEUR'}\n`
    t += '│◈├─⋄ 𝚂𝚃𝙰𝚃𝚄𝚂  : 𝙾𝙽𝙻𝙸𝙽𝙴\n'
    t += '│◈├─⋄ 𝚅𝙴𝚁𝚂𝙸𝙾𝙽  : 𝟸.𝟶.𝟶\n'
    t += `│◈├─⋄ 𝙼𝙾𝘿𝙴      : ${prive ? t('prive') : t('public')}\n`
    t += `│◈├─⋄ 𝙿𝚁𝙴𝙵𝙸𝚇   : ${p}\n`
    t += '╰─────\n  \n'

    if (cle === 'all') {
      for (const c of cats) {
        const l = present(c[2]).map((n) => p + n)
        if (l.length) t += bloc(c[0], c[1], l)
      }
    } else if (SOUS.find(([k]) => k === cle)) {
      const titre = SOUS.find(([k]) => k === cle)[1]
      const c = cats.find((x) => x[1] === titre)
      const l = c ? present(c[2]).map((n) => p + n) : []
      t += l.length ? bloc(c[0], c[1], l) : `⚠️ *${stylePro('AUCUNE COMMANDE ICI')}*\n\n`
    } else {
      const lignes = []
      for (const n of ['ping', 'pair']) if (noms.includes(n)) lignes.push(p + n)
      for (const [k, titre] of SOUS) {
        const c = cats.find((x) => x[1] === titre)
        if (c && present(c[2]).length) lignes.push(`${p}${k}menu`)
      }
      if (noms.includes('stymenu')) lignes.push(`${p}stymenu`)
      lignes.push(`${p}allmenu`)
      t += bloc('📂', 'MAIN MENU', lignes)
    }

    t += PIED.join('\n')

    let image
    try {
      image = fs.readFileSync('assets/channel.jpg')
    } catch {}
    if (image) await sock.sendMessage(jid, { image, caption: t, mentions, sendBrut: true, avecChaine: true })
    else await sock.sendMessage(jid, { text: t, mentions, sendBrut: true, avecChaine: true })
  },
}
