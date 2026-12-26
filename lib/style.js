import fs from 'fs'
import config from '../config.js'
import { chaine } from './chaine.js'
import { police, policeItalique } from './police.js'
import { stylePro } from './stylePro.js'

let miniature
try {
  miniature = fs.readFileSync('assets/channel.jpg')
} catch {}

function contexte() {
  if (chaine.jid) {
    return {
      isForwarded: true,
      forwardingScore: 1,
      forwardedNewsletterMessageInfo: {
        newsletterJid: chaine.jid,
        newsletterName: process.env.NOM_CHAINE || chaine.nom,
        serverMessageId: 143,
      },
    }
  }
  return {
    externalAdReply: {
      title: config.nomBot,
      body: '👉 VOIR LA CHAÎNE',
      sourceUrl: config.chaine,
      mediaType: 1,
      renderLargerThumbnail: false,
      thumbnail: miniature,
      showAdAttribution: false,
    },
  }
}

function styliser(ligne) {
  return ligne
    .split(/(```[^`\n]+```|@\d+|https?:\/\/\S+)/)
    // GRAS_CADRE : chaque morceau de texte est mis en gras, sans espaces collés aux astérisques
    .map((morceau, i) => {
      if (i % 2 === 1) return morceau
      const coeur = morceau.trim()
      if (!coeur) return morceau
      if (coeur.includes('*')) return morceau
      const debut = morceau.match(/^\s*/)[0]
      const fin = morceau.match(/\s*$/)[0]
      return debut + '*' + stylePro(coeur) + '*' + fin
    })
    .join('')
}

const SIGNATURE_BAS = ['> ⚡ ᴘᴏᴡᴇʀᴇᴅ ʙʏ', '> 𒋲 𝐌𝚵𝐋𝐈𝐎𝐃𝚫𝐒 𝐃𝚵𝐕 ⚡ 𝐓𝚵𝐂𝐇']

function cadre(texte) {
  const corps = texte.replace(config.signature, '').trim()
  const lignes = corps.split('\n').map((l) => (l.trim() ? '│◈├─⋄ ' + styliser(l) : '│'))
  return [
    '╭─⧼ ' + '🤖 *𝐌ᴇʟɪᴏᴅᴀs 𝐌ᴅ*' + ' ⧽──┈⊷',
    ...lignes,
    '╰──────────────────┈⊷',
    '',
    ...SIGNATURE_BAS,
  ].join('\n')
}

export function habiller(contenu) {
  if (!contenu || contenu.delete) return contenu
  if (contenu.sendBrut) {
    // CHAINE_PARTOUT : le bouton et l'effet transféré vont sur toutes les réponses
    const { sendBrut, avecChaine, sansChaine, ...propre } = contenu
    if (avecChaine !== false && !sansChaine) return { ...propre, contextInfo: { ...(propre.contextInfo || {}), ...contexte() } }
    return propre
  }

  if (contenu.image) {
    const legende =
      typeof contenu.caption === 'string' && !contenu.caption.trimStart().match(/^[┏╔╭┌]/)
        ? cadre(contenu.caption)
        : contenu.caption
    return { ...contenu, caption: legende, contextInfo: { ...(contenu.contextInfo || {}), ...contexte() } }
  }

  if (typeof contenu.text !== 'string' || contenu.text.startsWith(config.prefix)) return contenu

  const texte = contenu.text.trimStart().match(/^[┏╔╭┌]/) ? contenu.text : cadre(contenu.text)
  return { ...contenu, text: texte, contextInfo: { ...(contenu.contextInfo || {}), ...contexte() } }
}
