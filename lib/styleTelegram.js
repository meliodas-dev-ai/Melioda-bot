import config from '../config.js'
import { police } from './police.js'
import { stylePro } from './stylePro.js'

const PRESERVER = /(<code>[\s\S]*?<\/code>|<[^>]+>|https?:\/\/\S+|\/[a-z]+|@[A-Za-z0-9_]+)/

function styliser(ligne) {
  return ligne
    .split(PRESERVER)
    .map((m, i) => (i % 2 === 1 ? m : police(m)))
    .join('')
}

export function habiller(texte) {
  const lignes = texte.split('\n').map((l) => (l.trim() ? `│◈├─⋄ ${styliser(l)}` : '│'))
  return [
    `╭─⧼ 🤖 ${stylePro('MELIODAS MD')}⧽──┈⊷`,
    ...lignes,
    '╰──────────────────┈⊷',
    '',
    '> ⚡ ᴘᴏᴡᴇʀᴇᴅ ʙʏ',
    '> 𒋲 𝐌𝚵𝐋𝐈𝐎𝐃𝚫𝐒 𝐃𝚵𝐕 ⚡ 𝐓𝚵𝐂𝐇',
  ].join('\n')
}
